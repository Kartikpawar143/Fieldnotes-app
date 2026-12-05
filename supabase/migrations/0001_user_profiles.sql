-- Fieldnotes user profiles
-- Apply this migration in the Supabase SQL editor (or with `supabase db push`)
-- before using the authentication UI in a new environment.
--
-- Security model:
--   * Every row is owned by the authenticated Supabase user in `id`.
--   * RLS only allows a user to read, insert, or update their own row.
--   * The frontend never sends a user ID it invented: the AuthProvider takes
--     the ID from the verified Supabase session, and these policies enforce
--     auth.uid() = id even if a client tries to tamper with it.
--   * The service-role key is never used by the frontend.

create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_profiles_full_name_length
    check (full_name is null or char_length(full_name) between 2 and 80)
);

-- Older deployments created the table without an avatar column.
alter table public.user_profiles add column if not exists avatar_url text;

comment on table public.user_profiles is 'Fieldnotes profile data owned by the authenticated Supabase user.';

alter table public.user_profiles enable row level security;

revoke all on table public.user_profiles from anon;
grant select, insert, update on table public.user_profiles to authenticated;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.user_profiles;
create policy "Users can insert their own profile"
  on public.user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_updated_at();

-- Keep the profile row in sync when a Supabase Auth user is created. This
-- also covers projects that require email confirmation, where the browser has
-- no authenticated session immediately after sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (id, full_name, email)
  values (
    new.id,
    -- Never let untrusted sign-up metadata violate the profile constraint and
    -- roll back Supabase Auth user creation.
    case
      when char_length(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''))) between 2 and 80
        then btrim(new.raw_user_meta_data ->> 'full_name')
      else null
    end,
    new.email
  )
  on conflict (id) do update
    set full_name = coalesce(excluded.full_name, public.user_profiles.full_name),
        email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
