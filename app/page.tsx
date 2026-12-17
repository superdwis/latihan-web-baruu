import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { AddTodo } from "@/app/components/add-todo";
import { TodoItem, type Todo } from "@/app/components/todo-item";
import { createClient } from "@/lib/supabase/server";

async function Todos() {
  // getClaims() membaca Date.now() untuk cek token expired, jadi harus jalan saat request
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const [profile, todos] = await Promise.all([
    supabase.from("users").select("name, email").single(),
    supabase
      .from("todos")
      .select("id, title, is_completed, todo_media(id, path, url, name, mime_type, size)")
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "todo_media" }),
  ]);
  if (todos.error?.code === "PGRST200") {
    throw new Error("Tabel todo_media belum ada. Jalankan supabase/media.sql di SQL Editor Supabase.");
  }
  if (todos.error) throw new Error(todos.error.message);

  const items = todos.data as Todo[];
  const done = items.filter((t) => t.is_completed).length;

  return (
    <>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Todos</h1>
          <p className="text-sm text-zinc-500">
            {profile.data?.name || profile.data?.email || auth.claims.email}
          </p>
        </div>
        <form action={logout}>
          <button className="text-sm text-zinc-500 underline">Logout</button>
        </form>
      </header>

      <AddTodo />

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-zinc-500">Belum ada todo.</p>
      ) : (
        <>
          <p className="text-xs text-zinc-500">{done} dari {items.length} selesai</p>
          <ul className="space-y-2">
            {items.map((todo) => (
              <TodoItem key={todo.id} todo={todo} userId={auth.claims.sub} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-lg space-y-6 p-6 pt-16">
      <Suspense fallback={<p className="text-sm text-zinc-500">Memuat...</p>}>
        <Todos />
      </Suspense>
    </main>
  );
}
