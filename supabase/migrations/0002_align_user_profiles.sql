-- Align an existing public.user_profiles table with the Fieldnotes auth UI.
--
-- Some Fieldnotes environments created user_profiles from the Supabase
-- dashboard before 0001_user_profiles.sql existed. Those tables may be missing
-- the email column, the authenticated table grants, an INSERT policy, and the
-- hardened handle_new_user trigger. This migration brings such a table in line
-- with 0001 without dropping tables, deleting rows, or disabling RLS.
--
-- Safe to run more than once. Apply with `supabase db push` or the SQL editor.

alter table public.user_profiles add column if not exists email text;

-- Profiles are keyed by the Auth user id; the Auth record remains the source
-- of truth for the address. Only fill empty values.
update public.user_profiles as profile
set email = auth_user.email
from auth.users as auth_user
where auth_user.id = profile.id
  and profile.email is null;

alter table public.user_profiles enable row level security;

-- RLS policies only apply after the role has table privileges. anon never
-- needs access to profile rows.
revoke all on table public.user_profiles from anon;
grant select, insert, update on table public.user_profiles to authenticated;

-- Normalize the policy names from 0001 and ensure all three owner-only
-- operations exist. RLS stays enabled: every policy still requires
-- auth.uid() = id.
drop policy if exists "Users read own profile" on public.user_profiles;
drop policy if exists "Users update own profile" on public.user_profiles;
drop policy if exists "Users can read their own profile" on public.user_profiles;
drop policy if exists "Users can insert their own profile" on public.user_profiles;
drop policy if exists "Users can update their own profile" on public.user_profiles;

create policy "Users can read their own profile"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert their own profile"
  on public.user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Keep the profile row in sync when a Supabase Auth user is created, including
-- projects that require email confirmation (no browser session at sign-up).
-- Untrusted metadata must never violate the profile constraint and roll back
-- Auth user creation.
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

-- Add the length guard only when existing rows already satisfy it.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'user_profiles_full_name_length'
      and conrelid = 'public.user_profiles'::regclass
  ) and not exists (
    select 1
    from public.user_profiles
    where full_name is not null
      and char_length(full_name) not between 2 and 80
  ) then
    alter table public.user_profiles
      add constraint user_profiles_full_name_length
      check (full_name is null or char_length(full_name) between 2 and 80);
  end if;
end;
$$;
