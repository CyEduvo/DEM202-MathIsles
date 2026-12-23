-- Maths Isles: database setup for Supabase.
-- Run this whole file in your Supabase project: SQL Editor > New query > paste > Run.
-- It is safe to run again after an update: it keeps existing data.

-- Students' names and IDs (one row per student account)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  student_id text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;

-- Accounts that may open the lecturer dashboard
create table if not exists public.lecturers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- The class code students type when they create an account
create table if not exists public.class_settings (
  id int primary key default 1 check (id = 1),
  join_code text not null
);
insert into public.class_settings (id, join_code) values (1, 'CHANGE-ME') on conflict (id) do nothing;

-- One row for every game a student finishes
create table if not exists public.runs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  island text not null check (island in ('i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8')),
  right_count int not null check (right_count >= 0),
  total int not null check (total between 1 and 30),
  points int not null default 0 check (points between 0 and 1000),
  hints int not null default 0 check (hints between 0 and 30),
  created_at timestamptz not null default now(),
  check (right_count <= total)
);

-- One row for every question answered in a finished game
create table if not exists public.answers (
  id bigint generated always as identity primary key,
  run_id bigint not null references public.runs (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null,
  topic text not null,
  tier int not null check (tier between 1 and 3),
  correct boolean not null,
  hinted boolean not null default false
);
create index if not exists runs_user_idx on public.runs (user_id);
create index if not exists answers_user_idx on public.answers (user_id);
create index if not exists answers_run_idx on public.answers (run_id);

-- Is the signed-in person a lecturer?
create or replace function public.is_lecturer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.lecturers where user_id = auth.uid());
$$;

-- A new student joins the class with the class code
create or replace function public.join_class(p_code text, p_student_id text, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if not exists (select 1 from public.class_settings where id = 1 and join_code = p_code) then
    raise exception 'Wrong class code';
  end if;
  -- keep names and IDs plain: no control characters or angle brackets, sensible lengths
  p_name := left(trim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), 60);
  p_student_id := upper(regexp_replace(coalesce(p_student_id, ''), '\s', '', 'g'));
  if p_student_id !~ '^[A-Z0-9._-]{2,20}$' or length(p_name) < 1 then
    raise exception 'Name and student ID are needed';
  end if;
  insert into public.profiles (id, student_id, name, email)
  values (auth.uid(), p_student_id, p_name, lower(auth.jwt() ->> 'email'))
  on conflict (id) do update set name = excluded.name, email = excluded.email;
  -- every account that joins the class is a student (the roles table is made further down)
  if to_regclass('public.user_roles') is not null then
    execute 'insert into public.user_roles (user_id, role) values ($1, ''student'') on conflict do nothing' using auth.uid();
  end if;
end;
$$;

revoke all on function public.join_class(text, text, text) from public, anon;
grant execute on function public.join_class(text, text, text) to authenticated;
revoke all on function public.is_lecturer() from public, anon;
grant execute on function public.is_lecturer() to authenticated;

-- Row level security: each student sees only their own data; lecturers see everyone's
alter table public.profiles enable row level security;
alter table public.lecturers enable row level security;
alter table public.class_settings enable row level security;
alter table public.runs enable row level security;
alter table public.answers enable row level security;

drop policy if exists "own or lecturer can read profiles" on public.profiles;
create policy "own or lecturer can read profiles" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_lecturer());
drop policy if exists "lecturer can delete profiles" on public.profiles;
create policy "lecturer can delete profiles" on public.profiles
  for delete to authenticated using (public.is_lecturer());

drop policy if exists "see own lecturer row" on public.lecturers;
create policy "see own lecturer row" on public.lecturers
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "lecturer reads class code" on public.class_settings;
create policy "lecturer reads class code" on public.class_settings
  for select to authenticated using (public.is_lecturer());
drop policy if exists "lecturer changes class code" on public.class_settings;
create policy "lecturer changes class code" on public.class_settings
  for update to authenticated using (public.is_lecturer()) with check (public.is_lecturer());

drop policy if exists "own or lecturer can read runs" on public.runs;
create policy "own or lecturer can read runs" on public.runs
  for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
-- games are saved only through finish_run() below, which checks them; no direct writes
drop policy if exists "students add own runs" on public.runs;

drop policy if exists "own or lecturer can read answers" on public.answers;
create policy "own or lecturer can read answers" on public.answers
  for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
drop policy if exists "students add own answers" on public.answers;

-- Table rights for signed-in users. Some Supabase projects don't give these
-- automatically. The policies above still decide which rows each person sees.
grant usage on schema public to authenticated;
grant select, delete on public.profiles to authenticated;
grant select on public.lecturers to authenticated;
grant select, update on public.class_settings to authenticated;
grant select on public.runs to authenticated;
grant select on public.answers to authenticated;
revoke insert, update, delete on public.runs, public.answers from authenticated;
revoke update, insert on public.profiles from authenticated;
grant usage on all sequences in schema public to authenticated;

-- Nobody signed out can read or write anything
revoke all on public.profiles, public.lecturers, public.class_settings, public.runs, public.answers from anon;


-- =====================================================================
-- Part 2: avatars, wardrobe, timers, coins, shop and unlocks
-- Points, coins, unlocks and purchases are worked out here in the
-- database, never trusted from the game, so they can't be typed in.
-- =====================================================================

alter table public.profiles add column if not exists avatar jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists gender text;
alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add constraint profiles_gender_check check (gender is null or gender in ('male', 'female', 'other', 'unsaid'));

alter table public.runs add column if not exists seconds int;
alter table public.runs add column if not exists coins int not null default 0;
alter table public.runs add column if not exists medal text;
alter table public.runs add column if not exists bonus_right int not null default 0;
alter table public.answers add column if not exists bonus boolean not null default false;
alter table public.answers add column if not exists ms int;
alter table public.answers add column if not exists lost boolean not null default false;
alter table public.runs add column if not exists lost_count int not null default 0;
alter table public.runs add column if not exists chest text;
alter table public.runs add column if not exists chest_opened boolean not null default false;
alter table public.runs add column if not exists chest_reward jsonb;

-- each student's coins, shop items and unlocked characters
create table if not exists public.student_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  coins int not null default 0 check (coins >= 0),
  owned text[] not null default '{}',
  unlocked text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- One currency (coins), converted once per student. Before this, 5 points made 1 coin and shop prices
-- were 5 times smaller, so coins are multiplied by 5. Points from games played before coins existed
-- (games with no chest) become coins one for one.
alter table public.student_state add column if not exists one_currency boolean not null default false;
alter table public.student_state alter column one_currency set default true;
update public.student_state s
   set coins = s.coins * 5 + coalesce((select sum(r.points) from public.runs r where r.user_id = s.user_id and r.chest is null), 0),
       one_currency = true
 where not s.one_currency;
insert into public.student_state (user_id, coins, one_currency)
select r.user_id, coalesce(sum(r.points), 0), true from public.runs r
where not exists (select 1 from public.student_state s where s.user_id = r.user_id)
group by r.user_id;

-- everything a student can wear: free (price 0), shop items (price > 0) and characters won on an island (unlock)
create table if not exists public.items (
  id text primary key,
  slot text not null,
  price int not null default 0 check (price >= 0),
  unlock text
);
insert into public.items (id, slot, price, unlock) values
  ('species:human', 'species', 0, null),
  ('species:turtle', 'species', 0, 'i1'),
  ('species:crab', 'species', 0, 'i2'),
  ('species:frog', 'species', 0, 'i3'),
  ('species:parrot', 'species', 0, 'i4'),
  ('species:monkey', 'species', 0, 'i5'),
  ('species:bear', 'species', 0, 'i6'),
  ('species:robot', 'species', 0, 'i7'),
  ('species:dragon', 'species', 0, 'i8'),
  ('skin:sk1', 'skin', 0, null),
  ('skin:sk2', 'skin', 0, null),
  ('skin:sk7', 'skin', 0, null),
  ('skin:sk3', 'skin', 0, null),
  ('skin:sk8', 'skin', 0, null),
  ('skin:sk4', 'skin', 0, null),
  ('skin:sk5', 'skin', 0, null),
  ('skin:sk6', 'skin', 0, null),
  ('skin:sk9', 'skin', 0, null),
  ('skin:sk10', 'skin', 0, null),
  ('body:b1', 'body', 0, null),
  ('body:b2', 'body', 0, null),
  ('body:b3', 'body', 0, null),
  ('body:b4', 'body', 0, null),
  ('body:b5', 'body', 0, null),
  ('body:b6', 'body', 0, null),
  ('body:b7', 'body', 0, null),
  ('body:b8', 'body', 0, null),
  ('body:b9', 'body', 0, null),
  ('body:b10', 'body', 0, null),
  ('face:round', 'face', 0, null),
  ('face:oval', 'face', 0, null),
  ('face:wide', 'face', 0, null),
  ('face:square', 'face', 0, null),
  ('face:heart', 'face', 0, null),
  ('face:long', 'face', 0, null),
  ('hair:none', 'hair', 0, null),
  ('hair:buzz', 'hair', 0, null),
  ('hair:short', 'hair', 0, null),
  ('hair:side', 'hair', 0, null),
  ('hair:spiky', 'hair', 0, null),
  ('hair:bob', 'hair', 0, null),
  ('hair:long', 'hair', 0, null),
  ('hair:bun', 'hair', 0, null),
  ('hair:pigtails', 'hair', 0, null),
  ('hair:hijab', 'hair', 0, null),
  ('hair:curly', 'hair', 200, null),
  ('hair:ponytail', 'hair', 200, null),
  ('hair:wavy', 'hair', 200, null),
  ('hair:quiff', 'hair', 250, null),
  ('hair:braids', 'hair', 250, null),
  ('hair:twinbuns', 'hair', 250, null),
  ('hair:mohawk', 'hair', 300, null),
  ('hair:afro', 'hair', 300, null),
  ('hairColor:h1', 'hairColor', 0, null),
  ('hairColor:h2', 'hairColor', 0, null),
  ('hairColor:h3', 'hairColor', 0, null),
  ('hairColor:h9', 'hairColor', 0, null),
  ('hairColor:h4', 'hairColor', 0, null),
  ('hairColor:h5', 'hairColor', 0, null),
  ('hairColor:h10', 'hairColor', 0, null),
  ('hairColor:h8', 'hairColor', 0, null),
  ('hairColor:h6', 'hairColor', 0, null),
  ('hairColor:h11', 'hairColor', 0, null),
  ('hairColor:h7', 'hairColor', 0, null),
  ('hairColor:h12', 'hairColor', 0, null),
  ('hairColor:h13', 'hairColor', 0, null),
  ('hairColor:h14', 'hairColor', 0, null),
  ('brows:soft', 'brows', 0, null),
  ('brows:bold', 'brows', 0, null),
  ('brows:arched', 'brows', 0, null),
  ('brows:straight', 'brows', 0, null),
  ('brows:worried', 'brows', 0, null),
  ('brows:none', 'brows', 0, null),
  ('eyes:round', 'eyes', 0, null),
  ('eyes:big', 'eyes', 0, null),
  ('eyes:lashes', 'eyes', 0, null),
  ('eyes:happy', 'eyes', 0, null),
  ('eyes:sleepy', 'eyes', 0, null),
  ('eyes:cool', 'eyes', 0, null),
  ('eyes:wink', 'eyes', 150, null),
  ('eyes:sparkle', 'eyes', 200, null),
  ('eyes:heart', 'eyes', 300, null),
  ('eyes:shades', 'eyes', 400, null),
  ('eyeColor:e1', 'eyeColor', 0, null),
  ('eyeColor:e2', 'eyeColor', 0, null),
  ('eyeColor:e3', 'eyeColor', 0, null),
  ('eyeColor:e4', 'eyeColor', 0, null),
  ('eyeColor:e5', 'eyeColor', 0, null),
  ('eyeColor:e6', 'eyeColor', 0, null),
  ('eyeColor:e7', 'eyeColor', 0, null),
  ('eyeColor:e8', 'eyeColor', 0, null),
  ('mouth:smile', 'mouth', 0, null),
  ('mouth:grin', 'mouth', 0, null),
  ('mouth:open', 'mouth', 0, null),
  ('mouth:neutral', 'mouth', 0, null),
  ('mouth:smirk', 'mouth', 0, null),
  ('mouth:oh', 'mouth', 0, null),
  ('mouth:tongue', 'mouth', 100, null),
  ('cheeks:none', 'cheeks', 0, null),
  ('cheeks:blush', 'cheeks', 0, null),
  ('cheeks:freckles', 'cheeks', 0, null),
  ('outfit:tee', 'outfit', 0, null),
  ('outfit:aloha_red', 'outfit', 0, null),
  ('outfit:aloha_blue', 'outfit', 0, null),
  ('outfit:tank', 'outfit', 0, null),
  ('outfit:stripes', 'outfit', 0, null),
  ('outfit:dress', 'outfit', 0, null),
  ('outfit:jersey', 'outfit', 200, null),
  ('outfit:overalls', 'outfit', 250, null),
  ('outfit:hoodie', 'outfit', 300, null),
  ('outfit:labcoat', 'outfit', 350, null),
  ('outfit:vest', 'outfit', 400, null),
  ('outfit:wetsuit', 'outfit', 500, null),
  ('outfit:suit', 'outfit', 600, null),
  ('outfit:hero', 'outfit', 750, null),
  ('topColor:auto', 'topColor', 0, null),
  ('topColor:c1', 'topColor', 0, null),
  ('topColor:c2', 'topColor', 0, null),
  ('topColor:c3', 'topColor', 0, null),
  ('topColor:c4', 'topColor', 0, null),
  ('topColor:c5', 'topColor', 0, null),
  ('topColor:c6', 'topColor', 0, null),
  ('topColor:c7', 'topColor', 0, null),
  ('topColor:c8', 'topColor', 0, null),
  ('topColor:c9', 'topColor', 0, null),
  ('topColor:c10', 'topColor', 0, null),
  ('topColor:c11', 'topColor', 0, null),
  ('topColor:c12', 'topColor', 0, null),
  ('topColor:c13', 'topColor', 0, null),
  ('bottom:shorts', 'bottom', 0, null),
  ('bottom:khaki', 'bottom', 0, null),
  ('bottom:jeans', 'bottom', 0, null),
  ('bottom:trousers', 'bottom', 0, null),
  ('bottom:skirt', 'bottom', 0, null),
  ('bottom:longskirt', 'bottom', 0, null),
  ('bottom:board', 'bottom', 150, null),
  ('shoes:sneakers', 'shoes', 0, null),
  ('shoes:white', 'shoes', 0, null),
  ('shoes:sandals', 'shoes', 0, null),
  ('shoes:barefoot', 'shoes', 0, null),
  ('shoes:boots', 'shoes', 150, null),
  ('shoes:flippers', 'shoes', 300, null),
  ('shoes:gold', 'shoes', 600, null),
  ('hat:none', 'hat', 0, null),
  ('hat:headband', 'hat', 0, null),
  ('hat:songkok', 'hat', 0, null),
  ('hat:bow', 'hat', 100, null),
  ('hat:beanie', 'hat', 150, null),
  ('hat:straw', 'hat', 200, null),
  ('hat:cap', 'hat', 250, null),
  ('hat:flowers', 'hat', 350, null),
  ('hat:pirate', 'hat', 600, null),
  ('hat:crown', 'hat', 1250, null),
  ('acc:none', 'acc', 0, null),
  ('acc:glasses', 'acc', 0, null),
  ('acc:bowtie', 'acc', 100, null),
  ('acc:lei', 'acc', 150, null),
  ('acc:specs', 'acc', 150, null),
  ('acc:scarf', 'acc', 200, null),
  ('acc:headphones', 'acc', 250, null),
  ('acc:backpack', 'acc', 300, null),
  ('acc:medal', 'acc', 500, null),
  ('decor:rug', 'decor', 0, null),
  ('decor:plant', 'decor', 0, null),
  ('decor:lamp', 'decor', 0, null),
  ('decor:shelf', 'decor', 0, null),
  ('decor:pedestal', 'decor', 0, null),
  ('decor:beanbag', 'decor', 0, null),
  ('decor:table', 'decor', 0, null),
  ('decor:palm', 'decor', 150, null),
  ('decor:surfboard', 'decor', 200, null),
  ('decor:rainbowrug', 'decor', 250, null),
  ('decor:fishtank', 'decor', 300, null),
  ('decor:hammock', 'decor', 350, null),
  ('decor:jukebox', 'decor', 400, null),
  ('decor:telescope', 'decor', 500, null),
  ('decor:tiki', 'decor', 600, null)
on conflict (id) do update set slot = excluded.slot, price = excluded.price, unlock = excluded.unlock;

-- a game must be started here first, so the database knows how long it really took
create table if not exists public.run_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  island text not null,
  started_at timestamptz not null default now(),
  used boolean not null default false
);
create index if not exists run_tokens_user_idx on public.run_tokens (user_id, started_at desc);

-- =====================================================================
-- Part 3: trophies and each student's house
-- Trophies are only given out by finish_run() below. A house layout is
-- saved through save_house(), which checks every trophy and decoration in it.
-- =====================================================================
create table if not exists public.trophies (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (id ~ '^(i[1-8]|all):[a-z0-9]{2,20}$'),
  earned_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.houses (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  layout jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_state enable row level security;
alter table public.items enable row level security;
alter table public.run_tokens enable row level security;
drop policy if exists "own or lecturer can read state" on public.student_state;
create policy "own or lecturer can read state" on public.student_state
  for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
alter table public.trophies enable row level security;
alter table public.houses enable row level security;
drop policy if exists "own or lecturer can read trophies" on public.trophies;
create policy "own or lecturer can read trophies" on public.trophies for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
drop policy if exists "own or lecturer can read house" on public.houses;
create policy "own or lecturer can read house" on public.houses for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
grant select on public.trophies, public.houses to authenticated;
revoke insert, update, delete on public.trophies, public.houses from authenticated, anon;
revoke all on public.trophies, public.houses from anon;
drop policy if exists "anyone signed in reads items" on public.items;
create policy "anyone signed in reads items" on public.items for select to authenticated using (true);
grant select on public.student_state, public.items to authenticated;
revoke insert, update, delete on public.student_state, public.items from authenticated;
revoke all on public.run_tokens from authenticated;
revoke all on public.student_state, public.items, public.run_tokens from anon;

-- start a game: returns a ticket that finish_run needs
create or replace function public.start_run(p_island text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'Join your class first'; end if;
  if p_island is null or p_island not in ('i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8') then raise exception 'Unknown island'; end if;
  if (select count(*) from public.run_tokens where user_id = auth.uid() and started_at > now() - interval '1 minute') >= 6 then
    raise exception 'Too many games started at once. Wait a minute and try again.';
  end if;
  delete from public.run_tokens where user_id = auth.uid() and started_at < now() - interval '1 day';
  insert into public.run_tokens (user_id, island) values (auth.uid(), p_island) returning id into v_id;
  return v_id;
end;
$$;

-- finish a game: checks it, works out points, coins, medal and unlocks, and saves it
create or replace function public.finish_run(p_token uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.run_tokens%rowtype;
  a jsonb;
  v_elapsed numeric; v_core int; v_cn int := 0; v_bn int := 0; v_ln int := 0; v_lost boolean;
  v_right int := 0; v_streak int := 0; v_points int := 0; v_hints int := 0; v_bonus_right int := 0; v_bonus_ms int := 0;
  v_medal text := null; v_coins int; v_stars int; v_run bigint; v_new text[] := '{}'; v_bal int; v_sp text;
  v_correct boolean; v_hinted boolean; v_bonus boolean; v_tier int; v_ms int; v_chest text;
  v_best int := 0; v_tro text[] := '{}'; v_newt text[] := '{}';
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into t from public.run_tokens where id = p_token and user_id = auth.uid() for update;
  if not found then raise exception 'This game could not be checked. Please play it again.'; end if;
  if t.used then raise exception 'This game was already saved.'; end if;
  v_elapsed := extract(epoch from now() - t.started_at);
  if v_elapsed > 7200 then raise exception 'This game took too long to save. Please play it again.'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) > 200 then raise exception 'This game does not look complete.'; end if;
  v_core := 25;   -- every island has 25 main questions

  for a in select value from jsonb_array_elements(p_answers) loop
    if jsonb_typeof(a) <> 'object'
       or coalesce(a ->> 'kind', '') !~ '^[a-z0-9_]{2,40}$'
       or coalesce(a ->> 'topic', '') not in ('i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7')
       or (t.island <> 'i8' and a ->> 'topic' <> t.island)
       or coalesce(a ->> 'tier', '') not in ('1', '2', '3')
       or jsonb_typeof(a -> 'correct') <> 'boolean' then
      raise exception 'This game does not look right.';
    end if;
    v_correct := (a ->> 'correct')::boolean;
    v_hinted := coalesce((a ->> 'hinted')::boolean, false);
    v_bonus := coalesce((a ->> 'bonus')::boolean, false);
    v_lost := coalesce((a ->> 'lost')::boolean, false);
    v_ms := least(greatest(coalesce((a ->> 'ms')::numeric, 0), 0), 600000)::int;
    if v_lost then
      v_ln := v_ln + 1;          -- a part played again after losing all lives: kept for the records, no points
      if v_bonus then raise exception 'This game does not look right.'; end if;
    elsif v_bonus then
      if v_cn < v_core then raise exception 'This game does not look right.'; end if;   -- bonus questions come after the main ones
      v_bn := v_bn + 1; v_bonus_ms := v_bonus_ms + v_ms;
      if v_correct then v_bonus_right := v_bonus_right + 1; v_points := v_points + 15; end if;
    else
      v_cn := v_cn + 1;
      if v_hinted then v_hints := v_hints + 1; end if;
      if v_correct then
        v_right := v_right + 1; v_streak := v_streak + 1; v_best := greatest(v_best, v_streak);
        v_points := v_points + case when v_hinted then 5 else 10 + least(10, 2 * (v_streak - 1)) end;
      else v_streak := 0; end if;
    end if;
  end loop;
  if v_cn <> v_core or v_bn > 3 or v_ln > 150 then raise exception 'This game does not look complete.'; end if;
  if v_elapsed < (v_cn + v_bn + v_ln) * 2 then raise exception 'That was too fast to be real. Please play the game again.'; end if;
  if v_bonus_ms > 65000 then raise exception 'The bonus round took longer than its timer.'; end if;

  v_stars := case when v_right >= ceil(v_core * 0.9) then 3 when v_right >= ceil(v_core * 0.7) then 2 when v_right >= ceil(v_core * 0.5) then 1 else 0 end;
  if v_stars >= 1 then   -- medals for speed need at least half right
    v_medal := case when v_elapsed <= v_core * 25 + 75 then 'gold' when v_elapsed <= v_core * 40 + 75 then 'silver' when v_elapsed <= v_core * 60 + 75 then 'bronze' else null end;
  end if;
  -- coins are the only currency: every coin from answers, plus a coin bonus for a speed medal
  v_coins := v_points + case v_medal when 'gold' then 75 when 'silver' then 40 when 'bronze' then 15 else 0 end;
  v_chest := case v_stars when 3 then 'gold' when 2 then 'silver' when 1 then 'bronze' else 'wood' end;   -- every finished game earns one chest

  insert into public.runs (user_id, island, right_count, total, points, hints, seconds, coins, medal, bonus_right, lost_count, chest)
  values (auth.uid(), t.island, v_right, v_core, v_points, v_hints, round(v_elapsed)::int, v_coins, v_medal, v_bonus_right, v_ln, v_chest)
  returning id into v_run;
  insert into public.answers (run_id, user_id, kind, topic, tier, correct, hinted, bonus, lost, ms)
  select v_run, auth.uid(), x ->> 'kind', x ->> 'topic', (x ->> 'tier')::int, (x ->> 'correct')::boolean,
         coalesce((x ->> 'hinted')::boolean, false), coalesce((x ->> 'bonus')::boolean, false), coalesce((x ->> 'lost')::boolean, false),
         least(greatest(coalesce((x ->> 'ms')::numeric, 0), 0), 600000)::int
  from jsonb_array_elements(p_answers) x;
  update public.run_tokens set used = true where id = p_token;

  insert into public.student_state (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  if v_right = v_core and v_ln = 0 then   -- every main question right and no lives lost: this island's character joins the wardrobe
    select id into v_sp from public.items where slot = 'species' and unlock = t.island;
    if v_sp is not null and not exists (select 1 from public.student_state where user_id = auth.uid() and v_sp = any (unlocked)) then
      v_new := array[v_sp];
    end if;
  end if;
  update public.student_state
     set coins = coins + v_coins, unlocked = unlocked || v_new, updated_at = now()
   where user_id = auth.uid()
  returning coins into v_bal;

  -- trophies for this game; each one can only be won once
  if v_stars >= 1 then v_tro := v_tro || (t.island || ':clear'); end if;
  if v_medal = 'gold' then v_tro := v_tro || (t.island || ':gold'); end if;
  if v_stars >= 1 and v_ln = 0 then v_tro := v_tro || (t.island || ':nolives'); end if;
  if v_right = v_core then v_tro := v_tro || (t.island || ':perfect'); end if;
  if v_bonus_right = 3 then v_tro := v_tro || (t.island || ':bonus'); end if;
  if v_best >= 10 then v_tro := v_tro || 'all:streak10'::text; end if;
  if v_best >= 20 then v_tro := v_tro || 'all:streak20'::text; end if;
  with ins as (insert into public.trophies (user_id, id) select auth.uid(), x from unnest(v_tro) x on conflict do nothing returning id)
  select coalesce(array_agg(id), '{}') into v_newt from ins;
  if (select count(*) from public.trophies where user_id = auth.uid() and id like 'i_:clear') = 8 then
    with ins as (insert into public.trophies (user_id, id) values (auth.uid(), 'all:clear') on conflict do nothing returning id)
    select v_newt || coalesce(array_agg(id), '{}') into v_newt from ins;
  end if;
  if (select count(*) from public.trophies where user_id = auth.uid() and id like 'i_:gold') = 8 then
    with ins as (insert into public.trophies (user_id, id) values (auth.uid(), 'all:gold') on conflict do nothing returning id)
    select v_newt || coalesce(array_agg(id), '{}') into v_newt from ins;
  end if;

  return jsonb_build_object('points', v_points, 'coins', v_coins, 'medal', v_medal, 'stars', v_stars, 'right', v_right,
                            'total', v_core, 'bonus_right', v_bonus_right, 'unlocked', to_jsonb(v_new), 'balance', v_bal,
                            'seconds', round(v_elapsed)::int, 'run_id', v_run, 'chest', v_chest, 'trophies', to_jsonb(v_newt));
end;
$$;

-- open the treasure chest of a finished game: once per game, contents picked here so they can't be chosen by the player
create or replace function public.open_chest(p_run bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r public.runs%rowtype; st public.student_state%rowtype; v_coins int; v_max int; v_chance numeric; v_item text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into r from public.runs where id = p_run and user_id = auth.uid() for update;
  if not found or r.chest is null then raise exception 'There is no chest for this game.'; end if;
  if r.chest_opened then raise exception 'This chest is already open.'; end if;
  case r.chest
    when 'gold' then v_coins := 175 + floor(random() * 126)::int; v_max := 1250; v_chance := 1;
    when 'silver' then v_coins := 100 + floor(random() * 76)::int; v_max := 600; v_chance := 0.5;
    when 'bronze' then v_coins := 50 + floor(random() * 51)::int; v_max := 300; v_chance := 0.25;
    else v_coins := 25 + floor(random() * 26)::int; v_max := 0; v_chance := 0;
  end case;
  insert into public.student_state (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select * into st from public.student_state where user_id = auth.uid() for update;
  if random() < v_chance then
    select id into v_item from public.items where price > 0 and price <= v_max and not (id = any (st.owned)) order by random() limit 1;
  end if;
  update public.student_state
     set coins = coins + v_coins, owned = case when v_item is null then owned else owned || v_item end, updated_at = now()
   where user_id = auth.uid() returning * into st;
  update public.runs set chest_opened = true, coins = coins + v_coins,
         chest_reward = jsonb_build_object('coins', v_coins, 'item', v_item)
   where id = p_run;
  return jsonb_build_object('tier', r.chest, 'coins', v_coins, 'item', v_item, 'balance', st.coins, 'owned', to_jsonb(st.owned));
end;
$$;

-- buy something in the shop with coins
create or replace function public.buy_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_price int; v_state public.student_state%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select price into v_price from public.items where id = p_item and price > 0;
  if v_price is null then raise exception 'That item is not in the shop.'; end if;
  insert into public.student_state (user_id) select auth.uid() where exists (select 1 from public.profiles where id = auth.uid()) on conflict (user_id) do nothing;
  select * into v_state from public.student_state where user_id = auth.uid() for update;
  if not found then raise exception 'Join your class first'; end if;
  if p_item = any (v_state.owned) then raise exception 'You already have this.'; end if;
  if v_state.coins < v_price then raise exception 'Not enough coins yet.'; end if;
  update public.student_state set coins = coins - v_price, owned = owned || p_item, updated_at = now()
   where user_id = auth.uid() returning * into v_state;
  return jsonb_build_object('balance', v_state.coins, 'owned', to_jsonb(v_state.owned));
end;
$$;

-- save the look: only items the student may wear are accepted
create or replace function public.save_avatar(p_avatar jsonb, p_gender text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare k text; v text; it public.items%rowtype; st public.student_state%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'Join your class first'; end if;
  if p_gender is not null and p_gender not in ('male', 'female', 'other', 'unsaid') then raise exception 'Unknown choice'; end if;
  if p_avatar is null or jsonb_typeof(p_avatar) <> 'object' or length(p_avatar::text) > 1200 then raise exception 'That look could not be saved.'; end if;
  select * into st from public.student_state where user_id = auth.uid();
  for k, v in select key, value #>> '{}' from jsonb_each(p_avatar) loop
    if k not in ('species', 'skin', 'body', 'face', 'hair', 'hairColor', 'brows', 'eyes', 'eyeColor', 'mouth', 'cheeks', 'outfit', 'topColor', 'bottom', 'shoes', 'hat', 'acc') then raise exception 'That look could not be saved.'; end if;
    select * into it from public.items where id = k || ':' || coalesce(v, '') and slot = k;
    if not found then raise exception 'That look could not be saved.'; end if;
    if it.unlock is not null and not (it.id = any (coalesce(st.unlocked, '{}'))) then raise exception 'Win that island with every answer right to use this character.'; end if;
    if it.price > 0 and not (it.id = any (coalesce(st.owned, '{}'))) then raise exception 'Buy that in the shop first.'; end if;
  end loop;
  update public.profiles set avatar = p_avatar, gender = p_gender where id = auth.uid();
end;
$$;

revoke all on function public.start_run(text) from public, anon;
revoke all on function public.finish_run(uuid, jsonb) from public, anon;
revoke all on function public.buy_item(text) from public, anon;
revoke all on function public.save_avatar(jsonb, text) from public, anon;
revoke all on function public.open_chest(bigint) from public, anon;
grant execute on function public.open_chest(bigint) to authenticated;
grant execute on function public.start_run(text) to authenticated;
grant execute on function public.finish_run(uuid, jsonb) to authenticated;
grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.save_avatar(jsonb, text) to authenticated;

-- save the house: every trophy must be won, every decoration free or bought, and everything inside the room
create or replace function public.save_house(p_layout jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare e jsonb; k text; st public.student_state%rowtype; v_price int; v_seen text[] := '{}'; v_n int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'Join your class first'; end if;
  if p_layout is null or jsonb_typeof(p_layout) <> 'array' or jsonb_array_length(p_layout) > 80 or length(p_layout::text) > 12000 then raise exception 'That room could not be saved.'; end if;
  select * into st from public.student_state where user_id = auth.uid();
  for e in select value from jsonb_array_elements(p_layout) loop
    if jsonb_typeof(e) <> 'object' or (select count(*) from jsonb_object_keys(e)) <> 4
       or jsonb_typeof(e -> 'x') <> 'number' or jsonb_typeof(e -> 'z') <> 'number' or jsonb_typeof(e -> 'r') <> 'number'
       or abs((e ->> 'x')::numeric) > 4.6 or abs((e ->> 'z')::numeric) > 4.6 or abs((e ->> 'r')::numeric) > 7 then
      raise exception 'That room could not be saved.';
    end if;
    k := coalesce(e ->> 'k', '');
    if k like 'trophy:%' then
      if not exists (select 1 from public.trophies where user_id = auth.uid() and id = substr(k, 8)) then raise exception 'You have not won that trophy yet.'; end if;
      if k = any (v_seen) then raise exception 'Each trophy can go in the room once.'; end if;
      v_seen := v_seen || k;
    elsif k like 'decor:%' then
      select price into v_price from public.items where id = k and slot = 'decor';
      if v_price is null then raise exception 'That room could not be saved.'; end if;
      if v_price > 0 and not (k = any (coalesce(st.owned, '{}'))) then raise exception 'Buy that in the shop first.'; end if;
      select count(*) into v_n from jsonb_array_elements(p_layout) x where x ->> 'k' = k;
      if v_n > 6 then raise exception 'That is too many of one thing.'; end if;
    else
      raise exception 'That room could not be saved.';
    end if;
  end loop;
  insert into public.houses (user_id, layout, updated_at) values (auth.uid(), p_layout, now())
  on conflict (user_id) do update set layout = excluded.layout, updated_at = now();
end;
$$;
revoke all on function public.save_house(jsonb) from public, anon;
grant execute on function public.save_house(jsonb) to authenticated;

-- Lecturers can play the game too. Their game profile is marked staff, so the dashboard leaves it out of class results.
alter table public.profiles add column if not exists staff boolean not null default false;
create or replace function public.join_as_lecturer()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not public.is_lecturer() then raise exception 'Only lecturers can do this.'; end if;
  insert into public.profiles (id, student_id, name, email, staff)
  values (auth.uid(), 'STAFF-' || upper(substr(replace(auth.uid()::text, '-', ''), 1, 8)),
          left(coalesce(nullif(split_part(v_email, '@', 1), ''), 'Lecturer'), 60), v_email, true)
  on conflict (id) do update set staff = true;
end;
$$;
revoke all on function public.join_as_lecturer() from public, anon;
grant execute on function public.join_as_lecturer() to authenticated;


-- ---------- account roles: student, lecturer, superadmin ----------
-- An account can have more than one role. Superadmins manage lecturers and superadmins from the dashboard.
create table if not exists public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('student', 'lecturer', 'superadmin')),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);
-- existing accounts: lecturers stay lecturers, everyone else in the class is a student
insert into public.user_roles (user_id, role) select user_id, 'lecturer' from public.lecturers on conflict do nothing;
insert into public.user_roles (user_id, role) select id, 'student' from public.profiles where not staff on conflict do nothing;

create or replace function public.is_lecturer()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.lecturers where user_id = auth.uid())
      or exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('lecturer', 'superadmin'));
$$;
create or replace function public.is_superadmin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'superadmin');
$$;
revoke all on function public.is_superadmin() from public, anon;
grant execute on function public.is_superadmin() to authenticated;

alter table public.user_roles enable row level security;
drop policy if exists "own or lecturer can read roles" on public.user_roles;
create policy "own or lecturer can read roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
revoke all on public.user_roles from anon;
revoke insert, update, delete on public.user_roles from authenticated;
grant select on public.user_roles to authenticated;

-- Superadmins: every account with its roles
create or replace function public.list_accounts()
returns table (user_id uuid, email text, name text, student_id text, roles text[], created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_superadmin() then raise exception 'Only a superadmin can do this.'; end if;
  return query
    select u.id, u.email::text, p.name, p.student_id,
           coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}'),
           u.created_at
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.email;
end;
$$;
revoke all on function public.list_accounts() from public, anon;
grant execute on function public.list_accounts() to authenticated;

-- Superadmins: give or take away a role
create or replace function public.set_role(p_user uuid, p_role text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superadmin() then raise exception 'Only a superadmin can do this.'; end if;
  if p_role not in ('student', 'lecturer', 'superadmin') then raise exception 'Unknown role.'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'That account does not exist.'; end if;
  if p_user = auth.uid() and p_role = 'superadmin' and not p_on then raise exception 'You cannot remove your own superadmin role.'; end if;
  if p_on then
    insert into public.user_roles (user_id, role) values (p_user, p_role) on conflict do nothing;
    if p_role = 'lecturer' then insert into public.lecturers (user_id) values (p_user) on conflict do nothing; end if;
  else
    delete from public.user_roles where user_id = p_user and role = p_role;
    if p_role = 'lecturer' then delete from public.lecturers where user_id = p_user; end if;
  end if;
  -- lecturers' and superadmins' games are kept out of class results
  update public.profiles set staff = exists (select 1 from public.user_roles where user_id = p_user and role in ('lecturer', 'superadmin'))
  where id = p_user;
end;
$$;
revoke all on function public.set_role(uuid, text, boolean) from public, anon;
grant execute on function public.set_role(uuid, text, boolean) to authenticated;

-- ---------- student sign-in emails use the school domain ----------
-- Accounts made earlier as ID@students.example.com become ID@eduvoacademy.edu.my (the same as
-- STUDENT_EMAIL_DOMAIN in config.example.js). Safe to run again; an address already in use is left alone.
do $$
declare v_old text := '@students.example.com'; v_new text := '@eduvoacademy.edu.my';
begin
  update auth.users u set email = split_part(u.email, '@', 1) || v_new
  where u.email like '%' || v_old
    and not exists (select 1 from auth.users x where x.email = split_part(u.email, '@', 1) || v_new);
  update auth.identities i
  set identity_data = jsonb_set(i.identity_data, '{email}', to_jsonb(split_part(i.identity_data ->> 'email', '@', 1) || v_new))
  where i.provider = 'email' and i.identity_data ->> 'email' like '%' || v_old
    and exists (select 1 from auth.users u where u.id = i.user_id and u.email = split_part(i.identity_data ->> 'email', '@', 1) || v_new);
  update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is distinct from u.email;
end;
$$;

-- ---------- superadmins: fix or remove a student account ----------
-- Only for accounts that are not lecturers or superadmins (take those roles away first).
-- pgcrypto is already on in every Supabase project; this line only makes sure.
create extension if not exists pgcrypto with schema extensions;

-- Change a student's name or student ID, or give them a new password. A student ID change also changes
-- what they sign in with. An account that never finished joining the class gets its profile here.
-- Returns the student ID they now sign in with.
create or replace function public.admin_update_account(p_user uuid, p_name text, p_student_id text, p_password text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_email text; v_domain text; v_new_email text; v_prof public.profiles%rowtype; v_has_prof boolean;
begin
  if not public.is_superadmin() then raise exception 'Only a superadmin can do this.'; end if;
  select email into v_email from auth.users where id = p_user;
  if not found then raise exception 'That account does not exist.'; end if;
  if exists (select 1 from public.user_roles where user_id = p_user and role in ('lecturer', 'superadmin')) then
    raise exception 'This is a lecturer or superadmin account. Take those roles away first.';
  end if;
  select * into v_prof from public.profiles where id = p_user;
  v_has_prof := found;
  -- same rules as joining the class
  p_name := left(trim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), 60);
  p_student_id := upper(regexp_replace(coalesce(p_student_id, ''), '\s', '', 'g'));
  if p_name = '' then p_name := coalesce(v_prof.name, ''); end if;
  if p_student_id = '' then p_student_id := coalesce(v_prof.student_id, ''); end if;
  if p_student_id !~ '^[A-Z0-9._-]{2,20}$' then
    raise exception 'A student ID can only have letters, numbers, dots, dashes and underscores (2 to 20 characters).';
  end if;
  if length(p_name) < 1 then raise exception 'Type the student''s name.'; end if;
  if exists (select 1 from public.profiles where student_id = p_student_id and id <> p_user) then
    raise exception 'Another student already has the ID %.', p_student_id;
  end if;
  if coalesce(p_password, '') <> '' and length(p_password) < 8 then
    raise exception 'Choose a password with at least 8 characters.';
  end if;

  -- the sign-in address follows the student ID: ID@school domain
  v_domain := split_part(coalesce(v_email, ''), '@', 2);
  if v_domain = '' or v_domain = 'students.example.com' then v_domain := 'eduvoacademy.edu.my'; end if;
  v_new_email := regexp_replace(lower(p_student_id), '[^a-z0-9._-]', '_', 'g') || '@' || v_domain;
  if v_new_email is distinct from lower(v_email) then
    if exists (select 1 from auth.users where lower(email) = v_new_email and id <> p_user) then
      raise exception 'Another account already signs in as %. Delete that account first if it is not used.', p_student_id;
    end if;
    update auth.users set email = v_new_email, updated_at = now() where id = p_user;
    update auth.identities set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(v_new_email))
    where user_id = p_user and provider = 'email';
  end if;
  -- a made-up school address can't receive mail, so the account counts as confirmed
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = p_user;
  if coalesce(p_password, '') <> '' then
    update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), updated_at = now()
    where id = p_user;
  end if;

  if v_has_prof then
    update public.profiles set name = p_name, student_id = p_student_id, email = v_new_email where id = p_user;
  else
    insert into public.profiles (id, student_id, name, email) values (p_user, p_student_id, p_name, v_new_email);
  end if;
  insert into public.user_roles (user_id, role) values (p_user, 'student') on conflict do nothing;
  return p_student_id;
end;
$$;
revoke all on function public.admin_update_account(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_account(uuid, text, text, text) to authenticated;

-- Delete a student account with all its games, coins, trophies and house.
create or replace function public.admin_delete_account(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_superadmin() then raise exception 'Only a superadmin can do this.'; end if;
  if p_user = auth.uid() then raise exception 'You cannot delete your own account.'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'That account does not exist.'; end if;
  if exists (select 1 from public.user_roles where user_id = p_user and role in ('lecturer', 'superadmin')) then
    raise exception 'This is a lecturer or superadmin account. Take those roles away first.';
  end if;
  delete from auth.users where id = p_user;   -- everything else of theirs goes with it
end;
$$;
revoke all on function public.admin_delete_account(uuid) from public, anon;
grant execute on function public.admin_delete_account(uuid) to authenticated;
