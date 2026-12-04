-- Safal Vidyalaya: parent testimonials shown in "Parents speak" on the Home and Life pages.
-- Run once in Supabase -> SQL Editor -> New query -> paste -> Run (after 002). Safe to run again.
--
-- Only quotes from parents who agreed to be featured. A testimonial cannot be published unless
-- `permission` is ticked. Principal and office manage them; visitors only read published ones.

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  quote text not null, quote_gu text, quote_hi text,
  name text not null, name_gu text, name_hi text,      -- e.g. 'Parent of a Std 5 student'
  permission boolean not null default false,          -- the parent agreed to be quoted on the website
  published boolean not null default false,
  sort int not null default 0,
  constraint publish_needs_permission check (not published or permission)
);
alter table public.testimonials enable row level security;

drop policy if exists "public can read published testimonials" on public.testimonials;
create policy "public can read published testimonials" on public.testimonials for select to anon, authenticated
  using (published = true);

drop policy if exists "office manage testimonials" on public.testimonials;
create policy "office manage testimonials" on public.testimonials for all to authenticated
  using (public.my_role() in ('principal', 'office')) with check (public.my_role() in ('principal', 'office'));
