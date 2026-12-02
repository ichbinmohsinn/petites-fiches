-- Run in the staging SQL Editor as postgres after a learner has saved progress.
-- This test does not show account identifiers or alter persistent data.
begin read only;

do $$
declare
  owner_id uuid;
  outsider_id uuid := gen_random_uuid();
begin
  select user_id into owner_id from public.progress order by user_id limit 1;
  if owner_id is null then
    raise exception 'Save progress with a staging account before running this test';
  end if;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', owner_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  if (select count(*) from public.profiles where id = owner_id) <> 1
    or (select count(*) from public.progress where user_id = owner_id) <> 1 then
    raise exception 'The owner cannot read their own rows';
  end if;
  if exists (select 1 from public.profiles where id <> owner_id)
    or exists (select 1 from public.progress where user_id <> owner_id) then
    raise exception 'The owner can read another account''s rows';
  end if;

  perform set_config('request.jwt.claim.sub', outsider_id::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', outsider_id, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.profiles)
    or exists (select 1 from public.progress) then
    raise exception 'An unrelated authenticated identity can read private rows';
  end if;

  reset role;
end;
$$;

rollback;

select 'PASS: the owner can read their records and an unrelated identity cannot' as result;
