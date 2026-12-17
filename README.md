# Latihan Todo (Next.js + Supabase)

## Setup

1. Buat project baru di https://supabase.com/dashboard
2. Buka **SQL Editor**, paste isi `supabase/schema.sql`, klik **Run**.
   Lalu lakukan hal yang sama untuk `supabase/media.sql` (tabel media + bucket storage).
3. **Authentication > Sign In / Providers**: pastikan Email aktif.
   Untuk latihan, matikan **Confirm email** supaya setelah daftar langsung login.
   Kalau tetap aktif, tambahkan `http://localhost:3000/auth/callback` di
   **Authentication > URL Configuration > Redirect URLs**.
4. Salin env lalu isi URL dan Publishable key dari **Project Settings > API Keys**:
   ```bash
   cp .env.example .env.local
   ```
5. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
6. Buka http://localhost:3000

## Struktur

| File | Isi |
| --- | --- |
| `supabase/schema.sql` | Tabel `users`, `todos`, trigger, RLS |
| `supabase/media.sql` | Tabel `todo_media`, bucket `todo-media`, RLS storage |
| `app/media/[id]` | Link media: cek login, redirect ke signed URL |
| `proxy.ts` | Refresh session + proteksi halaman |
| `lib/supabase/server.ts` | Supabase client untuk server |
| `app/actions/` | Server actions: auth dan CRUD todo |
| `app/page.tsx` | Halaman daftar todo |
| `app/login`, `app/register` | Halaman login dan daftar |
