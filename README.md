# ClerkReady

Turns agenda and minutes PDFs into accessible web pages (WCAG 2.1 AA structure) for US small governments and special districts.

Live: https://clerkready.vercel.app (Vercel project `clerkready`, team "Michael's projects").

## How it works

1. `/try`: the browser reads the PDF with pdf.js (text, font size, bold, indent per line). The file itself never leaves the browser.
2. The text goes to the Supabase edge function `clerkready-convert` (project SwissDigitalStudio). It rate-limits by hashed IP, asks Claude to rebuild the structure, checks that no word was lost or added, and stores the result in `cr_documents`.
3. `/r/[slug]`: report for the clerk (checks, link, HTML download, pilot form).
4. `/d/[slug]`: the public accessible page the district links to. `/d/[slug]/raw` downloads a standalone HTML file.

Pilot requests land in `cr_leads`.

## Database (Supabase, project SwissDigitalStudio)

- `cr_documents`: converted documents. No public listing; pages are read one at a time through the RPC `cr_get_document(slug)`.
- `cr_rate`: hashed IPs for the daily limit (service role only).
- `cr_leads`: pilot requests (service role only; read them in the Supabase dashboard).

## Secrets to set (once)

In Supabase → Project SwissDigitalStudio → Edge Functions → Secrets:

- `ANTHROPIC_API_KEY`: your Claude API key (required).
- `CLERKREADY_MODEL` (optional): defaults to `claude-sonnet-5-5`.
- `CLERKREADY_DAILY_LIMIT` (optional): free conversions per IP per day, default 8.

## Local development

```
npm install
npm run dev
```

The edge function source is in `supabase/functions/clerkready-convert/index.ts`.

## Next steps

- Accounts (Supabase Auth magic link) so a district sees all its documents.
- Stripe subscriptions ($49 / $99 / $149).
- Email inbox: forward a PDF, get the accessible link back (n8n).
- Custom domain.
