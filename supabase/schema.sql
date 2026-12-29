-- ============================================================================
-- Bhavan Portfolio — Contact Form Table & Security (RLS)
-- Paste and run this in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (
    char_length(trim(email)) between 5 and 254
    and position('..' in email) = 0
    and trim(email) ~* '^[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$'
  ),
  phone text not null check (
    char_length(trim(phone)) between 8 and 24
    and trim(phone) ~ '^\+?[\d\s()-]+$'
    and char_length(regexp_replace(phone, '\D', '', 'g')) between 8 and 15
  ),
  created_at timestamptz not null default now()
);

-- Index for quick sorting inside the Supabase Table Editor
create index if not exists contact_submissions_created_at_idx
  on public.contact_submissions (created_at desc);

-- Turn on Row Level Security (mandatory for public client keys)
alter table public.contact_submissions enable row level security;

-- Drop old policies if re-running this script
drop policy if exists "Allow public contact form inserts" on public.contact_submissions;
drop policy if exists "Allow authenticated admins to read contacts" on public.contact_submissions;

-- 1. Anyone visiting the portfolio can SUBMIT (INSERT) a new contact request.
--    They CANNOT read, edit, or delete anyone else's submissions.
create policy "Allow public contact form inserts"
  on public.contact_submissions
  for insert
  to anon, authenticated
  with check (true);

-- 2. Only signed-in dashboard/authenticated admins can read submitted rows.
create policy "Allow authenticated admins to read contacts"
  on public.contact_submissions
  for select
  to authenticated
  using (true);

-- Explicit table privileges for anon/authenticated roles
grant usage on schema public to anon, authenticated;
grant insert on table public.contact_submissions to anon, authenticated;
grant select on table public.contact_submissions to authenticated;

-- Immediately refresh PostgREST API schema cache so the table works right away
notify pgrst, 'reload schema';

-- ============================================================================
-- OPTIONAL: Email Delivery to bhavakanth1047@gmail.com
-- Supabase stores rows in Postgres by default. To email every submission:
--   1. Create a free account at https://resend.com and copy your API key.
--   2. In Supabase CLI:
--        supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
--        supabase functions deploy notify-contact --no-verify-jwt
--   3. The frontend automatically calls the `notify-contact` Edge Function
--      right after inserting into `contact_submissions`!
-- ============================================================================
