-- Admin dashboard: first-party page views (no cookie, daily-rotating visitor hash) and one stats RPC for the owner.
create table if not exists public.cr_pageviews (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null check (char_length(path) <= 200),
  referrer text check (referrer is null or char_length(referrer) <= 120),
  country text check (country is null or char_length(country) <= 2),
  visitor text not null check (char_length(visitor) <= 64),
  device text check (device is null or device in ('mobile','desktop'))
);
create index if not exists cr_pageviews_created_idx on public.cr_pageviews (created_at);
alter table public.cr_pageviews enable row level security;
drop policy if exists "anyone can record a page view" on public.cr_pageviews;
create policy "anyone can record a page view" on public.cr_pageviews for insert to anon, authenticated with check (true);
grant insert on public.cr_pageviews to anon, authenticated;

create or replace function public.cr_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(lower(auth.jwt()->>'email') in ('m.kaeser90@gmail.com','mkaeser90@gmail.com','michael@getclerkready.com'), false)
$$;
grant execute on function public.cr_is_admin() to authenticated;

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
      'active_accounts', (select count(distinct user_id) from docs where created_at >= t0 and user_id is not null)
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
