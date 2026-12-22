-- A token can remain valid briefly after the account disappears.
-- Restrict only this bucket, even on projects with other Storage policies.
create policy journal_media_active_profile on storage.objects
 as restrictive for insert to authenticated
 with check (
   bucket_id <> 'journal-media' or
   exists (select 1 from public.profiles where id = (select auth.uid()))
 );
