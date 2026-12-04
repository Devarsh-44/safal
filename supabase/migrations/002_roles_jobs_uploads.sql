-- Safal Vidyalaya: staff roles, editable open roles (careers), notice photos and tighter access.
-- Run once in Supabase -> SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- Roles, highest first:
--   principal : everything, plus adding, removing and changing staff
--   office    : admissions enquiries, messages, job applications, notices and open roles
--   teacher   : notices only
-- A login with no row in public.staff (or an inactive one) can see nothing.

-- ========== Staff and roles ==========
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  role text not null default 'teacher' check (role in ('principal', 'office', 'teacher')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;

-- The signed-in user's role, or null. security definer so policies can read staff without recursion.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid() and active
$$;
revoke all on function public.my_role() from public;
grant execute on function public.my_role() to anon, authenticated;

drop policy if exists "staff read self or principal" on public.staff;
create policy "staff read self or principal" on public.staff for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'principal');
-- No insert/update/delete policies: staff rows are changed only by /api/admin/staff, which checks
-- that the caller is the principal and then uses the service-role key.

-- Bootstrap: if nobody has a role yet, every existing login becomes principal (there is one today).
-- The principal can then add the real principal and change roles from the admin panel.
insert into public.staff (user_id, email, role)
select id, email, 'principal' from auth.users
where not exists (select 1 from public.staff)
on conflict (user_id) do nothing;

-- ========== Open roles on the Careers page ==========
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null, title_gu text, title_hi text,
  level text, level_gu text, level_hi text,        -- e.g. 'Std 9–10' or 'Admissions desk'
  medium text, medium_gu text, medium_hi text,     -- e.g. 'English medium'
  body text, body_gu text, body_hi text,
  campus text not null default 'gandhinagar' check (campus in ('gandhinagar', 'ahmedabad')),
  type text not null default 'teaching' check (type in ('teaching', 'staff')),
  sort int not null default 0,
  published boolean not null default true
);
alter table public.jobs enable row level security;

-- Seed the six roles the site listed before, only if the table is empty.
insert into public.jobs (title, title_gu, title_hi, level, level_gu, level_hi, medium, medium_gu, medium_hi, body, body_gu, body_hi, campus, type, sort)
select * from (values
  ('Mathematics teacher', 'ગણિત શિક્ષક', 'गणित शिक्षक', 'Std 9–10', 'ધોરણ 9–10', 'कक्षा 9–10', 'English medium', 'અંગ્રેજી માધ્યમ', 'अंग्रेज़ी माध्यम', 'Board-level maths, taught with a love of problem solving.', 'સમસ્યા ઉકેલવાના શોખ સાથે બોર્ડ સ્તરનું ગણિત.', 'समस्याएँ सुलझाने के शौक़ के साथ बोर्ड स्तर का गणित।', 'gandhinagar', 'teaching', 1),
  ('Science teacher (Physics)', 'વિજ્ઞાન શિક્ષક (ભૌતિકશાસ્ત્ર)', 'विज्ञान शिक्षक (भौतिकी)', 'Std 11–12', 'ધોરણ 11–12', 'कक्षा 11–12', 'Gujarati medium', 'ગુજરાતી માધ્યમ', 'गुजराती माध्यम', 'Physics explained through experiments.', 'પ્રયોગો દ્વારા ભૌતિકશાસ્ત્ર સમજાવતા શિક્ષક.', 'प्रयोगों से भौतिकी समझाने वाले शिक्षक।', 'gandhinagar', 'teaching', 2),
  ('Primary teacher', 'પ્રાથમિક શિક્ષક', 'प्राथमिक शिक्षक', 'Std 1–5', 'ધોરણ 1–5', 'कक्षा 1–5', 'English medium', 'અંગ્રેજી માધ્યમ', 'अंग्रेज़ी माध्यम', 'The joy of teaching reading, numbers and play.', 'વાંચન, અંકો અને રમત દ્વારા શીખવવાનો આનંદ.', 'पढ़ना, अंक और खेल के ज़रिए सिखाने का आनंद।', 'ahmedabad', 'teaching', 3),
  ('Robotics and computer teacher', 'રોબોટિક્સ અને કમ્પ્યુટર શિક્ષક', 'रोबोटिक्स और कंप्यूटर शिक्षक', 'Std 1–8', 'ધોરણ 1–8', 'कक्षा 1–8', 'Both media', 'બંને માધ્યમ', 'दोनों माध्यम', 'Help children learn by building and coding.', 'બાળકોને બનાવીને અને કોડ કરીને શીખવો.', 'बच्चों को बनाकर और कोड करके सिखाइए।', 'gandhinagar', 'teaching', 4),
  ('Sports and yoga coach', 'રમતગમત અને યોગ કોચ', 'खेल और योग कोच', 'All standards', 'બધાં ધોરણ', 'सभी कक्षाएँ', 'Both media', 'બંને માધ્યમ', 'दोनों माध्यम', 'Daily games, yoga and the annual sports day.', 'દરરોજની રમતો, યોગ અને વાર્ષિક રમતોત્સવ.', 'रोज़ के खेल, योग और वार्षिक खेल दिवस।', 'gandhinagar', 'teaching', 5),
  ('Front office assistant', 'ફ્રન્ટ ઓફિસ સહાયક', 'फ़्रंट ऑफ़िस सहायक', 'Admissions desk', 'પ્રવેશ કાર્યાલય', 'प्रवेश कार्यालय', 'Gujarati, English, Hindi', 'ગુજરાતી, અંગ્રેજી, હિન્દી', 'गुजराती, अंग्रेज़ी, हिंदी', 'Welcoming parents, phones and admission enquiries.', 'વાલીઓનું સ્વાગત, ફોન અને પ્રવેશ પૂછપરછ.', 'अभिभावकों का स्वागत, फ़ोन और प्रवेश पूछताछ।', 'gandhinagar', 'staff', 6)
) as v
where not exists (select 1 from public.jobs);

-- ========== Access rules (replace the old "any signed-in user can do anything") ==========
drop policy if exists "staff full access enquiries"    on public.enquiries;
drop policy if exists "staff full access messages"     on public.messages;
drop policy if exists "staff full access applications" on public.applications;
drop policy if exists "staff full access news"         on public.news;

-- Visitors' forms: they may only create rows in the starting state.
drop policy if exists "public can submit enquiries"    on public.enquiries;
create policy "public can submit enquiries"    on public.enquiries    for insert to anon, authenticated with check (status = 'New');
drop policy if exists "public can submit messages"     on public.messages;
create policy "public can submit messages"     on public.messages     for insert to anon, authenticated with check (handled = false);
drop policy if exists "public can submit applications" on public.applications;
create policy "public can submit applications" on public.applications for insert to anon, authenticated with check (status = 'New');

-- Enquiries, messages, job applications: principal and office read and update; only the principal deletes.
drop policy if exists "office read enquiries"      on public.enquiries;
create policy "office read enquiries"      on public.enquiries    for select to authenticated using (public.my_role() in ('principal', 'office'));
drop policy if exists "office update enquiries"    on public.enquiries;
create policy "office update enquiries"    on public.enquiries    for update to authenticated using (public.my_role() in ('principal', 'office')) with check (public.my_role() in ('principal', 'office'));
drop policy if exists "principal delete enquiries" on public.enquiries;
create policy "principal delete enquiries" on public.enquiries    for delete to authenticated using (public.my_role() = 'principal');

drop policy if exists "office read messages"       on public.messages;
create policy "office read messages"       on public.messages     for select to authenticated using (public.my_role() in ('principal', 'office'));
drop policy if exists "office update messages"     on public.messages;
create policy "office update messages"     on public.messages     for update to authenticated using (public.my_role() in ('principal', 'office')) with check (public.my_role() in ('principal', 'office'));
drop policy if exists "principal delete messages"  on public.messages;
create policy "principal delete messages"  on public.messages     for delete to authenticated using (public.my_role() = 'principal');

drop policy if exists "office read applications"      on public.applications;
create policy "office read applications"      on public.applications for select to authenticated using (public.my_role() in ('principal', 'office'));
drop policy if exists "office update applications"    on public.applications;
create policy "office update applications"    on public.applications for update to authenticated using (public.my_role() in ('principal', 'office')) with check (public.my_role() in ('principal', 'office'));
drop policy if exists "principal delete applications" on public.applications;
create policy "principal delete applications" on public.applications for delete to authenticated using (public.my_role() = 'principal');

-- Notices: visitors read published ones; every active staff member (teachers too) manages them.
drop policy if exists "public can read published news" on public.news;
create policy "public can read published news" on public.news for select to anon, authenticated using (published = true);
drop policy if exists "staff manage news" on public.news;
create policy "staff manage news" on public.news for all to authenticated using (public.my_role() is not null) with check (public.my_role() is not null);

-- Open roles: visitors read published ones; principal and office manage them.
drop policy if exists "public can read published jobs" on public.jobs;
create policy "public can read published jobs" on public.jobs for select to anon, authenticated using (published = true);
drop policy if exists "office manage jobs" on public.jobs;
create policy "office manage jobs" on public.jobs for all to authenticated using (public.my_role() in ('principal', 'office')) with check (public.my_role() in ('principal', 'office'));

-- ========== Uploads ==========
-- Size and type limits are enforced by Supabase, not just the browser.
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
  where id = 'admission-docs';
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  where id = 'resumes';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news-images', 'news-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Children's documents and CVs: only the principal and office can open them.
drop policy if exists "staff can read uploads" on storage.objects;
create policy "staff can read uploads" on storage.objects for select to authenticated
  using (bucket_id in ('admission-docs', 'resumes') and public.my_role() in ('principal', 'office'));

-- Notice photos: any active staff member can add, replace or remove them (the bucket is public to read).
drop policy if exists "staff upload news images" on storage.objects;
create policy "staff upload news images" on storage.objects for insert to authenticated
  with check (bucket_id = 'news-images' and public.my_role() is not null);
drop policy if exists "staff change news images" on storage.objects;
create policy "staff change news images" on storage.objects for update to authenticated
  using (bucket_id = 'news-images' and public.my_role() is not null);
drop policy if exists "staff delete news images" on storage.objects;
create policy "staff delete news images" on storage.objects for delete to authenticated
  using (bucket_id = 'news-images' and public.my_role() is not null);
