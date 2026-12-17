-- Fitur media. Jalankan di Supabase Dashboard > SQL Editor, SETELAH schema.sql.
-- Aman dijalankan ulang.

-- =========================================================
-- Bucket storage (private, maks 10 MB per file)
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'todo-media', 'todo-media', false, 10485760,
  array[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.spreadsheet',
    'application/vnd.oasis.opendocument.presentation',
    'text/plain', 'text/csv'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- =========================================================
-- Tabel todo_media (banyak media untuk satu todo)
-- =========================================================
create table if not exists public.todo_media (
  id         uuid primary key default gen_random_uuid(),
  todo_id    bigint not null references public.todos (id) on delete cascade,
  user_id    uuid not null default auth.uid()
             references public.users (id) on delete cascade,
  path       text not null unique,            -- lokasi file di bucket todo-media
  url        text generated always as ('/media/' || id::text) stored, -- link media
  name       text not null check (char_length(name) between 1 and 255),
  mime_type  text not null,
  size       bigint not null check (size >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists todo_media_todo_id_idx on public.todo_media (todo_id);
create index if not exists todo_media_user_id_idx on public.todo_media (user_id);

drop trigger if exists todo_media_set_updated_at on public.todo_media;
create trigger todo_media_set_updated_at
  before update on public.todo_media
  for each row execute function public.set_updated_at();

-- =========================================================
-- Hak akses + RLS tabel
-- =========================================================
revoke all on public.todo_media from anon, authenticated;
grant select, delete on public.todo_media to authenticated;
grant insert (todo_id, path, name, mime_type, size) on public.todo_media to authenticated;
grant update (path, name, mime_type, size) on public.todo_media to authenticated;

alter table public.todo_media enable row level security;

drop policy if exists "todo_media_select_own" on public.todo_media;
create policy "todo_media_select_own" on public.todo_media
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "todo_media_insert_own" on public.todo_media;
create policy "todo_media_insert_own" on public.todo_media
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and starts_with(path, (select auth.uid())::text || '/')
    and exists (
      select 1 from public.todos t
      where t.id = todo_id and t.user_id = (select auth.uid())
    )
  );

drop policy if exists "todo_media_update_own" on public.todo_media;
create policy "todo_media_update_own" on public.todo_media
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and starts_with(path, (select auth.uid())::text || '/')
  );

drop policy if exists "todo_media_delete_own" on public.todo_media;
create policy "todo_media_delete_own" on public.todo_media
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================================
-- RLS storage: user hanya boleh akses folder dengan id-nya sendiri
-- =========================================================
drop policy if exists "todo_media_files_select_own" on storage.objects;
create policy "todo_media_files_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'todo-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "todo_media_files_insert_own" on storage.objects;
create policy "todo_media_files_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'todo-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "todo_media_files_delete_own" on storage.objects;
create policy "todo_media_files_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'todo-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
