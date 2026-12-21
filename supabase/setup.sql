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
  if length(trim(coalesce(p_student_id, ''))) < 2 or length(trim(coalesce(p_name, ''))) < 1 then
    raise exception 'Name and student ID are needed';
  end if;
  insert into public.profiles (id, student_id, name, email)
  values (auth.uid(), upper(regexp_replace(p_student_id, '\s', '', 'g')), left(trim(p_name), 60), lower(auth.jwt() ->> 'email'))
  on conflict (id) do update set name = excluded.name, email = excluded.email;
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
drop policy if exists "students add own runs" on public.runs;
create policy "students add own runs" on public.runs
  for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid()));

drop policy if exists "own or lecturer can read answers" on public.answers;
create policy "own or lecturer can read answers" on public.answers
  for select to authenticated using (user_id = auth.uid() or public.is_lecturer());
drop policy if exists "students add own answers" on public.answers;
create policy "students add own answers" on public.answers
  for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.runs r where r.id = run_id and r.user_id = auth.uid()));

-- Table rights for signed-in users. Some Supabase projects don't give these
-- automatically. The policies above still decide which rows each person sees.
grant usage on schema public to authenticated;
grant select, delete on public.profiles to authenticated;
grant select on public.lecturers to authenticated;
grant select, update on public.class_settings to authenticated;
grant select, insert on public.runs to authenticated;
grant select, insert on public.answers to authenticated;
grant usage on all sequences in schema public to authenticated;

-- Nobody signed out can read or write anything
revoke all on public.profiles, public.lecturers, public.class_settings, public.runs, public.answers from anon;
