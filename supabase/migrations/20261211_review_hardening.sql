-- TrustDrop: lock down public review reads and writes.
--
-- Review this with the Supabase SQL editor open, then run it once. It is
-- idempotent, but it changes access rules, so read the notes first.
--
-- What it does
--   1. Every new review starts as pending (approved = false).
--   2. The public (anon) key can only read *approved* reviews, and cannot read
--      reviewer_email at all — even if someone calls the REST API directly.
--   3. The public key can insert a review, but only as pending, with sane
--      length limits. It cannot set approved = true.
--   4. Owners can rename their own workspace.
--
-- Before running: check whether RLS is already enabled and which policies
-- exist, so you know what this adds to:
--   select tablename, rowsecurity from pg_tables where schemaname = 'public';
--   select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public';
--
-- Rollback: drop the policies named below and
--   alter table public.testimonials alter column approved set default true;
--   grant select on public.businesses, public.testimonials to anon;

begin;

-- ---------------------------------------------------------------- helpers --

-- One owner check for both tables. SECURITY DEFINER so it can read
-- businesses.email without tripping the caller's RLS. Covers legacy accounts
-- whose business row is matched by email rather than user id.
create or replace function public.trustdrop_owns_business(biz_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = biz_id
      and (
        b.id = (select auth.uid())
        or lower(b.email) = lower((select auth.jwt() ->> 'email'))
      )
  );
$$;

revoke all on function public.trustdrop_owns_business(uuid) from public;
grant execute on function public.trustdrop_owns_business(uuid) to authenticated;

-- --------------------------------------------------------------- defaults --

-- Nothing is public until the owner approves it.
alter table public.testimonials
  alter column approved set default false;

-- ------------------------------------------------------------------- RLS ---

alter table public.businesses enable row level security;
alter table public.testimonials enable row level security;

-- businesses ---------------------------------------------------------------

drop policy if exists "Public can read business name" on public.businesses;
create policy "Public can read business name"
  on public.businesses
  for select
  to anon
  using (true);

drop policy if exists "Owners can update their own business" on public.businesses;
create policy "Owners can update their own business"
  on public.businesses
  for update
  to authenticated
  using (public.trustdrop_owns_business(id))
  with check (public.trustdrop_owns_business(id));

-- testimonials -------------------------------------------------------------

drop policy if exists "Public can read approved reviews" on public.testimonials;
create policy "Public can read approved reviews"
  on public.testimonials
  for select
  to anon
  using (approved = true);

drop policy if exists "Public can submit pending reviews" on public.testimonials;
create policy "Public can submit pending reviews"
  on public.testimonials
  for insert
  to anon
  with check (
    approved = false
    and length(coalesce(reviewer_name, '')) between 1 and 80
    and length(coalesce(review_text, '')) between 3 and 1000
    and star_rating between 1 and 5
  );

-- Owners keep their wider access through the policies in
-- 20260928_auto_create_business.sql (select/update/delete on their own rows).

-- ------------------------------------------------------- column privileges --
--
-- Policies decide *which rows*; grants decide *which columns*. Together they
-- stop an anon client from selecting reviewer_email on an approved row.

revoke select on table public.testimonials from anon;
grant select (id, business_id, reviewer_name, star_rating, review_text, approved, created_at)
  on public.testimonials to anon;

-- businesses.email must never reach the public bundle either.
revoke select on table public.businesses from anon;
grant select (id, business_name, slug) on public.businesses to anon;

-- The insert path still needs its columns.
grant insert on public.testimonials to anon;

-- Owners keep full read on their own rows (dashboard uses select('*')).
grant select on table public.testimonials to authenticated;
grant select on table public.businesses to authenticated;

-- Owner approvals and deletes.
grant update on table public.testimonials to authenticated;
grant delete on table public.testimonials to authenticated;
grant update on table public.businesses to authenticated;

commit;
