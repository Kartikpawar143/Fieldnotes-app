-- Fieldnotes per-user learning data
-- Apply after 0001_user_profiles.sql.
--
-- A small JSONB store keeps bookmarks, learning progress, AZ-900 progress,
-- AWS lab progress, Azure scenario progress, and saved practice results tied
-- to the authenticated Supabase user. RLS enforces ownership independently of
-- the frontend; the client never sends a user ID it invented.

create table if not exists public.user_learning_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, category),
  constraint user_learning_data_category_length check (char_length(category) between 1 and 80)
);

comment on table public.user_learning_data is 'Private Fieldnotes learning data owned by the authenticated Supabase user.';

alter table public.user_learning_data enable row level security;

revoke all on table public.user_learning_data from anon;
grant select, insert, update on table public.user_learning_data to authenticated;

drop policy if exists "Users can read their own learning data" on public.user_learning_data;
create policy "Users can read their own learning data"
  on public.user_learning_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own learning data" on public.user_learning_data;
create policy "Users can insert their own learning data"
  on public.user_learning_data
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own learning data" on public.user_learning_data;
create policy "Users can update their own learning data"
  on public.user_learning_data
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_user_learning_data_updated_at on public.user_learning_data;
create trigger set_user_learning_data_updated_at
  before update on public.user_learning_data
  for each row
  execute function public.set_updated_at();
