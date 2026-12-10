-- AURIX customer profile preferences, avatar storage and location sharing.
begin;
alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists gender text,
  add column if not exists interests text[] not null default '{}',
  add column if not exists personalization_consent boolean not null default false,
  add column if not exists location_city text,
  add column if not exists location_state text,
  add column if not exists location_country text;
alter table public.profiles drop constraint if exists profiles_gender_allowed;
alter table public.profiles add constraint profiles_gender_allowed
  check (gender is null or gender in ('female','male','transgender','other'));
alter table public.profiles drop constraint if exists profiles_dob_not_future;
alter table public.profiles add constraint profiles_dob_not_future
  check (date_of_birth is null or date_of_birth <= current_date);
create table if not exists public.customer_location_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  latitude numeric(5,2) not null check (latitude between -90 and 90),
  longitude numeric(5,2) not null check (longitude between -180 and 180),
  accuracy_m integer,
  consent_source text not null default 'Customer tapped Use my current location',
  updated_at timestamptz not null default now()
);
alter table public.customer_location_shares enable row level security;
revoke all on public.customer_location_shares from anon, authenticated;
grant all on public.customer_location_shares to service_role;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('profile-avatars','profile-avatars',true,102400,array['image/webp'])
on conflict (id) do update set public=true,file_size_limit=102400,allowed_mime_types=array['image/webp'];
drop policy if exists "Users can view profile avatars" on storage.objects;
create policy "Users can view profile avatars" on storage.objects for select to public using (bucket_id='profile-avatars');
drop policy if exists "Users can upload own profile avatar" on storage.objects;
create policy "Users can upload own profile avatar" on storage.objects for insert to authenticated with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users can update own profile avatar" on storage.objects;
create policy "Users can update own profile avatar" on storage.objects for update to authenticated using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users can delete own profile avatar" on storage.objects;
create policy "Users can delete own profile avatar" on storage.objects for delete to authenticated using (bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
notify pgrst, 'reload schema';
commit;
