"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { BUCKET } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

async function getClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return supabase;
}

function cleanTitle(value: unknown) {
  const title = String(value ?? "").trim();
  if (!title || title.length > 255) throw new Error("Judul harus 1-255 karakter");
  return title;
}

// Kepemilikan data dijaga oleh RLS di database (lihat supabase/schema.sql).

export async function addTodo(formData: FormData) {
  const supabase = await getClient();
  const { error } = await supabase
    .from("todos")
    .insert({ title: cleanTitle(formData.get("title")) });
  if (error) throw new Error(error.message);
  refresh();
}

export async function toggleTodo(id: number, isCompleted: boolean) {
  const supabase = await getClient();
  const { error } = await supabase
    .from("todos")
    .update({ is_completed: isCompleted })
    .eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}

export async function updateTodo(id: number, title: string) {
  const supabase = await getClient();
  const { error } = await supabase
    .from("todos")
    .update({ title: cleanTitle(title) })
    .eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteTodo(id: number) {
  const supabase = await getClient();
  // Cascade hanya menghapus baris todo_media, file di storage harus dihapus sendiri
  const media = await supabase.from("todo_media").select("path").eq("todo_id", id);
  if (media.error) throw new Error(media.error.message);
  if (media.data.length) {
    const removed = await supabase.storage
      .from(BUCKET)
      .remove(media.data.map((m) => m.path));
    if (removed.error) throw new Error(removed.error.message);
  }

  const { error } = await supabase.from("todos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}
