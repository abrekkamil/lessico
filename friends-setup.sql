-- Lessico: the online copies of people who learn without a desktop.
--
-- Run this once, in the SQL editor of a NEW Supabase project that is used for
-- nothing else. Never run it in the project that keeps your own words.
-- It can be run again at any time: the copies that are there stay.
--
-- A copy is found by a personal code that only the learner has. The phone locks
-- the copy with that code before it sends it, so what is stored here cannot be
-- read by anybody else, the owner of this project included. The table itself is
-- closed: the app can only call the three functions below, and each needs the
-- code of one copy.

create table if not exists public.lessico_copies (
  id       text        not null,                 -- made from the code, and not turned back into it
  lang     text        not null,                 -- the language that is learnt
  rev      integer     not null default 1,       -- goes up by one with every save
  data     text        not null,                 -- locked on the phone
  made_at  timestamptz not null default now(),
  saved_at timestamptz not null default now(),
  primary key (id, lang)
);

alter table public.lessico_copies enable row level security;
revoke all on table public.lessico_copies from public, anon, authenticated;

-- What the app sends is hashed once more, so that somebody who sees this table
-- still cannot ask for a copy.
create or replace function public.lessico_copy_id(p_id text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_id is null or p_id !~ '^[0-9a-f]{64}$' then
    raise exception 'not a code';
  end if;
  return encode(sha256(convert_to(p_id, 'UTF8')), 'hex');
end;
$$;

-- Opens a copy. With the number of the last save the phone knows, a copy that
-- has not changed since is not sent again.
create or replace function public.lessico_load(p_id text, p_lang text, p_known integer default 0)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_copy public.lessico_copies%rowtype;
begin
  select * into found_copy
    from public.lessico_copies c
   where c.id = public.lessico_copy_id(p_id) and c.lang = p_lang;
  if not found then
    return jsonb_build_object('found', false);
  end if;
  if found_copy.rev = p_known then
    return jsonb_build_object('found', true, 'rev', found_copy.rev, 'same', true);
  end if;
  return jsonb_build_object('found', true, 'rev', found_copy.rev, 'data', found_copy.data);
end;
$$;

-- Saves a copy. p_base is the save the phone started from, 0 for a new copy. If
-- another device has saved since, nothing is written and its copy comes back:
-- the phone puts the two together and tries again.
create or replace function public.lessico_save(p_id text, p_lang text, p_base integer, p_data text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  the_id     text := public.lessico_copy_id(p_id);
  found_copy public.lessico_copies%rowtype;
  new_rev    integer;
begin
  if p_lang is null or p_lang !~ '^[a-z]{2}$' then
    raise exception 'not a language';
  end if;
  if p_data is null or length(p_data) < 1 or length(p_data) > 400000 then
    raise exception 'not a copy';
  end if;

  select * into found_copy
    from public.lessico_copies c
   where c.id = the_id and c.lang = p_lang
     for update;

  if not found then
    if coalesce(p_base, 0) > 0 then
      return jsonb_build_object('saved', false, 'gone', true);
    end if;
    -- Anybody can make a copy, so there is a limit to how many there can be:
    -- 500 in all and 30 new ones an hour. 500 full ones fit in a free project.
    if (select count(*) from public.lessico_copies) >= 500
       or (select count(*) from public.lessico_copies c where c.made_at > now() - interval '1 hour') >= 30 then
      return jsonb_build_object('saved', false, 'full', true);
    end if;
    insert into public.lessico_copies (id, lang, data)
    values (the_id, p_lang, p_data)
    on conflict do nothing
    returning rev into new_rev;
    if new_rev is not null then
      return jsonb_build_object('saved', true, 'rev', new_rev);
    end if;
    -- another device made it in this very moment
    select * into found_copy
      from public.lessico_copies c
     where c.id = the_id and c.lang = p_lang;
    return jsonb_build_object('saved', false, 'rev', found_copy.rev, 'data', found_copy.data);
  end if;

  if found_copy.rev is distinct from p_base then
    return jsonb_build_object('saved', false, 'rev', found_copy.rev, 'data', found_copy.data);
  end if;

  update public.lessico_copies c
     set data = p_data, rev = c.rev + 1, saved_at = now()
   where c.id = the_id and c.lang = p_lang
  returning c.rev into new_rev;
  return jsonb_build_object('saved', true, 'rev', new_rev);
end;
$$;

-- Deletes a copy for good.
create or replace function public.lessico_delete(p_id text, p_lang text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.lessico_copies c
   where c.id = public.lessico_copy_id(p_id) and c.lang = p_lang;
  get diagnostics n = row_count;
  return jsonb_build_object('deleted', n > 0);
end;
$$;

revoke all on function public.lessico_copy_id(text)                   from public, anon, authenticated;
revoke all on function public.lessico_load(text, text, integer)       from public, anon, authenticated;
revoke all on function public.lessico_save(text, text, integer, text) from public, anon, authenticated;
revoke all on function public.lessico_delete(text, text)              from public, anon, authenticated;
grant execute on function public.lessico_load(text, text, integer)       to anon;
grant execute on function public.lessico_save(text, text, integer, text) to anon;
grant execute on function public.lessico_delete(text, text)              to anon;

-- The setup tries itself out with a made-up copy and takes it away again. If
-- anything is wrong it stops here with a message that begins with "Lessico".
do $$
declare
  t text := repeat('0', 64);
  r jsonb;
begin
  perform public.lessico_delete(t, 'zz');

  r := public.lessico_load(t, 'zz', 0);
  if (r->>'found')::boolean is distinct from false then raise exception 'Lessico: a copy is there that should not be'; end if;
  r := public.lessico_save(t, 'zz', 0, 'one');
  -- a full project cannot take the made-up copy: then only the rest is looked at
  if (r->>'full')::boolean is distinct from true then
    if (r->>'saved')::boolean is distinct from true or (r->>'rev')::integer is distinct from 1 then raise exception 'Lessico: a new copy was not saved: %', r; end if;
    r := public.lessico_load(t, 'zz', 0);
    if r->>'data' is distinct from 'one' then raise exception 'Lessico: the copy did not come back: %', r; end if;
    r := public.lessico_load(t, 'zz', 1);
    if r->>'data' is not null or (r->>'same')::boolean is distinct from true then raise exception 'Lessico: a copy that did not change was sent again'; end if;
    r := public.lessico_save(t, 'zz', 1, 'two');
    if (r->>'rev')::integer is distinct from 2 then raise exception 'Lessico: the second save went wrong: %', r; end if;
    r := public.lessico_save(t, 'zz', 1, 'three');
    if (r->>'saved')::boolean is distinct from false or r->>'data' is distinct from 'two' then raise exception 'Lessico: an older phone could write over a newer copy'; end if;
    r := public.lessico_delete(t, 'zz');
    if (r->>'deleted')::boolean is distinct from true then raise exception 'Lessico: the copy was not deleted'; end if;
    r := public.lessico_save(t, 'zz', 2, 'four');
    if (r->>'gone')::boolean is distinct from true then raise exception 'Lessico: a deleted copy came back'; end if;
  end if;

  if has_table_privilege('anon', 'public.lessico_copies', 'select')
     or has_table_privilege('anon', 'public.lessico_copies', 'insert')
     or has_table_privilege('anon', 'public.lessico_copies', 'update')
     or has_table_privilege('anon', 'public.lessico_copies', 'delete') then
    raise exception 'Lessico: the table is not closed';
  end if;
  if not has_function_privilege('anon', 'public.lessico_load(text, text, integer)', 'execute')
     or not has_function_privilege('anon', 'public.lessico_save(text, text, integer, text)', 'execute')
     or not has_function_privilege('anon', 'public.lessico_delete(text, text)', 'execute') then
    raise exception 'Lessico: the app may not use the functions';
  end if;
end;
$$;

notify pgrst, 'reload schema';

select 'Lessico is ready. ' || count(*) || ' copies are kept here.' as result
  from public.lessico_copies;
