-- Baseline for a fresh Supabase project used for private accounts.
-- The Petites Fiches staging project already ran this baseline via SQL Editor.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 30),
  avatar text not null default '🙂'
    check (char_length(avatar) <= 16),
  created_at timestamptz not null default now()
);

create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;

revoke all on public.profiles, public.progress from public, anon, authenticated;
grant select on public.profiles, public.progress to authenticated;
grant update (display_name, avatar) on public.profiles to authenticated;
grant insert (user_id, data), update (data) on public.progress to authenticated;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Edit own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Read own progress" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Create own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Update own progress" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.pf_create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(pg_catalog.btrim(pg_catalog.left(
        pg_catalog.btrim(new.raw_user_meta_data ->> 'display_name'), 30
      )), ''),
      'Learner'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger pf_create_profile
after insert on auth.users
for each row execute function public.pf_create_profile();

revoke all on function public.pf_create_profile() from public, anon, authenticated;

insert into public.profiles (id, display_name)
select id, 'Learner' from auth.users
on conflict (id) do nothing;

create function public.pf_bump_progress_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger pf_bump_progress_revision
before update on public.progress
for each row execute function public.pf_bump_progress_revision();

revoke all on function public.pf_bump_progress_revision() from public, anon, authenticated;

commit;
