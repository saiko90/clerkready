-- ClerkReady, 3 Dec 2026: free scanner log, automatic conversion of watched pages, admin stats.
-- Safe to run more than once.

-- 1. New document sources: converted from a web address, or by automatic conversion.
alter table public.cr_documents drop constraint if exists cr_documents_source_check;
alter table public.cr_documents add constraint cr_documents_source_check check (source = any (array['web','email','wordpress','watch']));

-- 2. Scanner log (no personal data: the scanned site and the counts shown to the visitor).
create table if not exists public.cr_scans (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  host text not null check (char_length(host) <= 200),
  pdf_count int not null default 0,
  checked int not null default 0,
  failing int not null default 0,
  risk text
);
alter table public.cr_scans enable row level security;

-- 3. Watched pages (automatic conversion), at most 5 per account.
create table if not exists public.cr_watches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url text not null check (char_length(url) <= 500 and url ~* '^https?://'),
  label text check (label is null or char_length(label) <= 120),
  active boolean not null default true,
  seen text[],
  last_checked_at timestamptz,
  last_error text,
  last_found int,
  created_at timestamptz not null default now()
);
create index if not exists cr_watches_due_idx on public.cr_watches (active, last_checked_at);
alter table public.cr_watches enable row level security;
drop policy if exists "own watches: read" on public.cr_watches;
drop policy if exists "own watches: add" on public.cr_watches;
drop policy if exists "own watches: change" on public.cr_watches;
drop policy if exists "own watches: remove" on public.cr_watches;
create policy "own watches: read" on public.cr_watches for select to authenticated using (user_id = auth.uid());
create policy "own watches: add" on public.cr_watches for insert to authenticated
  with check (user_id = auth.uid() and (select count(*) from public.cr_watches w where w.user_id = auth.uid()) < 5);
create policy "own watches: change" on public.cr_watches for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own watches: remove" on public.cr_watches for delete to authenticated using (user_id = auth.uid());
revoke all on public.cr_watches from anon, authenticated;
grant select, delete on public.cr_watches to authenticated;
grant insert (url, label) on public.cr_watches to authenticated;
grant update (active, label) on public.cr_watches to authenticated;

-- 4. Hourly job: the function checks the pages not visited in the last 20 hours.
create table if not exists public.cr_settings (key text primary key, value text not null);
alter table public.cr_settings enable row level security;
revoke all on public.cr_settings from anon, authenticated;
insert into public.cr_settings (key, value) values ('cron_key', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;

select cron.unschedule('clerkready-watch') where exists (select 1 from cron.job where jobname = 'clerkready-watch');
select cron.schedule('clerkready-watch', '17 * * * *', $job$
  select net.http_post(
    url := 'https://srcvnqfgtazupuzwznrr.supabase.co/functions/v1/clerkready-scan',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.cr_settings where key = 'cron_key')),
    body := '{"action":"watch-run"}'::jsonb,
    timeout_milliseconds := 10000
  );
$job$);

-- 5. Admin stats: add scans and watched pages.
create or replace function public.cr_admin_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  d int := greatest(1, least(coalesce(p_days, 30), 365));
  t0 timestamptz := date_trunc('day', now()) - make_interval(days => d - 1);
  p0 timestamptz := t0 - make_interval(days => d);
  res jsonb;
begin
  if not public.cr_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;

  with internal as (
    select id from auth.users
    where lower(email) ~ '^m\.?kaeser90(\+[^@]*)?@gmail\.com$' or lower(email) like '%@getclerkready.com'
  ),
  accts as (
    select p.*, u.email from cr_profiles p join auth.users u on u.id = p.user_id
    where p.user_id not in (select id from internal)
  ),
  docs as (
    select * from cr_documents where user_id is null or user_id not in (select id from internal)
  ),
  pv as (select * from cr_pageviews),
  paying as (select * from accts where plan is not null and sub_status in ('active','trialing','past_due')),
  days as (select generate_series(t0, date_trunc('day', now()), interval '1 day') as day)
  select jsonb_build_object(
    'days', d,
    'kpi', jsonb_build_object(
      'visitors', (select count(distinct visitor) from pv where created_at >= t0),
      'visitors_prev', (select count(distinct visitor) from pv where created_at >= p0 and created_at < t0),
      'pageviews', (select count(*) from pv where created_at >= t0),
      'pageviews_prev', (select count(*) from pv where created_at >= p0 and created_at < t0),
      'docs', (select count(*) from docs where created_at >= t0),
      'docs_prev', (select count(*) from docs where created_at >= p0 and created_at < t0),
      'docs_anon', (select count(*) from docs where created_at >= t0 and user_id is null),
      'pages', (select coalesce(sum(pages),0) from docs where created_at >= t0),
      'signups', (select count(*) from accts where created_at >= t0),
      'signups_prev', (select count(*) from accts where created_at >= p0 and created_at < t0),
      'leads', (select count(*) from cr_leads where created_at >= t0),
      'paying', (select count(*) from paying),
      'mrr', (select coalesce(sum(case plan when 'starter' then 49 when 'district' then 99 when 'town' then 149 else 0 end
                 * case when billing_interval = 'year' then 10.0/12 else 1 end), 0) from paying),
      'accounts_total', (select count(*) from accts),
      'docs_total', (select count(*) from docs),
      'active_accounts', (select count(distinct user_id) from docs where created_at >= t0 and user_id is not null),
      'scans', (select count(*) from cr_scans where created_at >= t0),
      'watches', (select count(*) from cr_watches w where w.active and w.user_id not in (select id from internal))
    ),
    'by_source', (select coalesce(jsonb_object_agg(src, n), '{}') from (select coalesce(source,'web') src, count(*) n from docs where created_at >= t0 group by 1) s),
    'series', (select jsonb_agg(jsonb_build_object(
        'day', to_char(dd.day, 'YYYY-MM-DD'),
        'visitors', (select count(distinct visitor) from pv where created_at >= dd.day and created_at < dd.day + interval '1 day'),
        'pageviews', (select count(*) from pv where created_at >= dd.day and created_at < dd.day + interval '1 day'),
        'docs', (select count(*) from docs where created_at >= dd.day and created_at < dd.day + interval '1 day'),
        'signups', (select count(*) from accts where created_at >= dd.day and created_at < dd.day + interval '1 day')
      ) order by dd.day) from days dd),
    'top_pages', (select coalesce(jsonb_agg(x), '[]') from (select path, count(*) views, count(distinct visitor) visitors from pv where created_at >= t0 group by path order by 2 desc limit 10) x),
    'referrers', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(nullif(referrer,''),'Direct') referrer, count(distinct visitor) visitors from pv where created_at >= t0 group by 1 order by 2 desc limit 8) x),
    'countries', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(country,'?') country, count(distinct visitor) visitors from pv where created_at >= t0 group by 1 order by 2 desc limit 8) x),
    'devices', (select coalesce(jsonb_object_agg(coalesce(device,'?'), n), '{}') from (select device, count(distinct visitor) n from pv where created_at >= t0 group by 1) x),
    'recent_docs', (select coalesce(jsonb_agg(x), '[]') from (
        select dc.created_at, dc.title, dc.organization, coalesce(dc.source,'web') source, dc.pages, dc.slug, u.email
        from docs dc left join auth.users u on u.id = dc.user_id order by dc.created_at desc limit 15) x),
    'recent_scans', (select coalesce(jsonb_agg(x), '[]') from (select created_at, host, pdf_count, checked, failing, risk from cr_scans order by created_at desc limit 15) x),
    'accounts', (select coalesce(jsonb_agg(x), '[]') from (
        select a.email, a.organization, a.created_at, a.plan, a.sub_status, a.billing_interval,
          (select count(*) from cr_documents c where c.user_id = a.user_id) docs,
          (select max(created_at) from cr_documents c where c.user_id = a.user_id) last_doc
        from accts a order by a.created_at desc limit 50) x),
    'leads', (select coalesce(jsonb_agg(x), '[]') from (select email, organization, created_at, document_slug from cr_leads order by created_at desc limit 30) x)
  ) into res;
  return res;
end $$;
revoke all on function public.cr_admin_stats(int) from public, anon;
grant execute on function public.cr_admin_stats(int) to authenticated;
