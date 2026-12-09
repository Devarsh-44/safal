-- Safal Vidyalaya: sensible size limits on what visitors can send.
-- The public forms already check lengths, but anyone could post straight to the database with the
-- public key. These limits stop a spammer from stuffing megabytes of text into the school's tables.
-- Run once in Supabase -> SQL Editor -> New query -> paste -> Run. Safe to run again.
-- NOT VALID: existing rows are left alone; only new rows are checked.

alter table public.enquiries drop constraint if exists enquiries_sizes;
alter table public.enquiries add constraint enquiries_sizes check (
  char_length(coalesce(parent_name, '')) <= 120 and char_length(coalesce(student_name, '')) <= 120
  and char_length(coalesce(phone, '')) <= 25 and char_length(coalesce(email, '')) <= 200
  and char_length(coalesce(ref, '')) <= 40 and char_length(coalesce(source, '')) <= 40
  and char_length(coalesce(standard, '')) <= 60 and char_length(coalesce(stream, '')) <= 40
  and char_length(coalesce(medium, '')) <= 40 and char_length(coalesce(campus, '')) <= 60
  and char_length(coalesce(relation, '')) <= 40 and pg_column_size(docs) <= 4000
) not valid;

alter table public.messages drop constraint if exists messages_sizes;
alter table public.messages add constraint messages_sizes check (
  char_length(name) <= 120 and char_length(phone) <= 25
  and char_length(coalesce(email, '')) <= 200 and char_length(message) <= 4000
) not valid;

alter table public.applications drop constraint if exists applications_sizes;
alter table public.applications add constraint applications_sizes check (
  char_length(name) <= 120 and char_length(phone) <= 25 and char_length(email) <= 200
  and char_length(coalesce(subject, '')) <= 200 and char_length(coalesce(address, '')) <= 300
  and char_length(coalesce(experience, '')) <= 80 and char_length(coalesce(qualification, '')) <= 300
  and char_length(coalesce(message, '')) <= 4000 and char_length(coalesce(resume_path, '')) <= 300
) not valid;
