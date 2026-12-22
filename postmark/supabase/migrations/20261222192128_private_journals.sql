-- Compatible with a blank Supabase project or the original Postmark profiles table.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null, byline text not null default '',
 center_reactive_stamps boolean not null default true,
 label_density text not null default 'rich' check (label_density in ('rich','minimal'))
);
create table public.journals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 issue_number bigint generated always as identity,
 city text not null check(length(trim(city)) between 1 and 100),
 country text not null check(length(trim(country)) between 1 and 100),
 headline text not null check(length(trim(headline)) between 1 and 150),
 story text not null check(length(trim(story)) between 1 and 20000),
 lat double precision not null check(lat between -90 and 90),
 lon double precision not null check(lon between -180 and 180),
 photos uuid[] not null default '{}' check(cardinality(photos)<=8 and array_position(photos,null) is null),
 audio uuid, visited_at date not null default current_date,
 created_at timestamptz not null default now(),
 revision integer not null default 1
);
create index journals_author_created on public.journals(user_id,created_at desc);
alter table public.profiles enable row level security;
alter table public.journals enable row level security;
revoke all on public.journals,public.profiles from anon,public;
grant select,insert,update on public.profiles to authenticated;
grant select,insert,update,delete on public.journals to authenticated;
create policy profile_owner on public.profiles for all to authenticated
 using (id=(select auth.uid())) with check(id=(select auth.uid()));
create policy journal_owner on public.journals for all to authenticated
 using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
-- Media names are non-overwriteable. No public reads or public URLs.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('journal-media','journal-media',false,12582912,array['image/jpeg','audio/mp4','audio/x-m4a']);
create policy journal_media_read on storage.objects for select to authenticated
 using(bucket_id='journal-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy journal_media_add on storage.objects for insert to authenticated
 with check(bucket_id='journal-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and array_length(storage.foldername(name),1)=1 and storage.extension(name) in ('jpg','m4a'));
create policy journal_media_delete on storage.objects for delete to authenticated
 using(bucket_id='journal-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
