-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor.
-- Aman dijalankan ulang.

-- =========================================================
-- Tabel users (profil). Email & password dikelola Supabase Auth
-- di auth.users; password TIDAK disimpan di tabel ini.
-- =========================================================
create table if not exists public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- Tabel todos
-- =========================================================
create table if not exists public.todos (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid()
               references public.users (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 255),
  is_completed boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists todos_user_id_created_at_idx
  on public.todos (user_id, created_at desc);

-- =========================================================
-- updated_at otomatis
-- =========================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists todos_set_updated_at on public.todos;
create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

-- =========================================================
-- Sinkronisasi auth.users -> public.users
-- =========================================================
create or replace function public.handle_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'name')
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

revoke execute on function public.handle_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_changed on auth.users;
create trigger on_auth_user_changed
  after insert or update of email on auth.users
  for each row execute function public.handle_auth_user();

-- User yang sudah terdaftar sebelum script ini dijalankan
insert into public.users (id, email, name)
select id, email, raw_user_meta_data ->> 'name'
from auth.users
where email is not null
on conflict (id) do nothing;

-- =========================================================
-- Hak akses + Row Level Security
-- =========================================================
revoke all on public.users, public.todos from anon, authenticated;

grant select on public.users to authenticated;
grant update (name) on public.users to authenticated;

grant select, delete on public.todos to authenticated;
grant insert (title, is_completed) on public.todos to authenticated;
grant update (title, is_completed) on public.todos to authenticated;

alter table public.users enable row level security;
alter table public.todos enable row level security;

drop policy if exists "users_select_own" on public.users;
create policy "users_select_own" on public.users
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own" on public.users
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "todos_select_own" on public.todos;
create policy "todos_select_own" on public.todos
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "todos_insert_own" on public.todos;
create policy "todos_insert_own" on public.todos
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "todos_update_own" on public.todos;
create policy "todos_update_own" on public.todos
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "todos_delete_own" on public.todos;
create policy "todos_delete_own" on public.todos
  for delete to authenticated
  using ((select auth.uid()) = user_id);
