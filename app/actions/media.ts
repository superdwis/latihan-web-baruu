"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { BUCKET, type FileMeta } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

async function getClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return supabase;
}

// File sudah di-upload dari browser; action ini menyimpan relasinya ke todo.
export async function addMedia(todoId: number, file: FileMeta) {
  const supabase = await getClient();
  const { path, name, mime_type, size } = file;
  const { error } = await supabase
    .from("todo_media")
    .insert({ todo_id: todoId, path, name, mime_type, size });
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function replaceMedia(id: string, file: FileMeta) {
  const supabase = await getClient();
  const old = await supabase
    .from("todo_media")
    .select("path")
    .eq("id", id)
    .single();
  if (old.error) return { error: old.error.message };

  const { path, name, mime_type, size } = file;
  const { error } = await supabase
    .from("todo_media")
    .update({ path, name, mime_type, size })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return { error: error.message };

  if (old.data.path !== path) {
    const removed = await supabase.storage.from(BUCKET).remove([old.data.path]);
    if (removed.error) console.error("Gagal hapus file lama:", removed.error);
  }
  refresh();
  return {};
}

export async function deleteMedia(id: string) {
  const supabase = await getClient();
  const row = await supabase
    .from("todo_media")
    .select("path")
    .eq("id", id)
    .single();
  if (row.error) return { error: row.error.message };

  const removed = await supabase.storage.from(BUCKET).remove([row.data.path]);
  if (removed.error) return { error: removed.error.message };

  const { error } = await supabase.from("todo_media").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return {};
}
