"use client";

import { useRef, useState, useTransition } from "react";
import { addMedia, deleteMedia, replaceMedia } from "@/app/actions/media";
import {
  ACCEPT,
  BUCKET,
  MAX_SIZE,
  MIME_BY_EXT,
  formatSize,
  type FileMeta,
  type Media,
} from "@/lib/media";
import { createClient } from "@/lib/supabase/client";

async function upload(file: File, userId: string, todoId: number) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mime = MIME_BY_EXT[ext];
  if (!mime) throw new Error(`Tipe file .${ext} tidak didukung`);
  if (file.size > MAX_SIZE) throw new Error(`${file.name} lebih dari 10 MB`);

  const path = `${userId}/${todoId}/${crypto.getRandomValues(new Uint32Array(4)).join("-")}.${ext}`;
  const { error } = await createClient()
    .storage.from(BUCKET)
    .upload(path, new Blob([file], { type: mime }), { contentType: mime });
  if (error) throw new Error(error.message);

  return {
    path,
    name: file.name.slice(-255),
    mime_type: mime,
    size: file.size,
  } satisfies FileMeta;
}

export function TodoMedia({
  todoId,
  userId,
  media,
}: {
  todoId: number;
  userId: string;
  media: Media[];
}) {
  const input = useRef<HTMLInputElement>(null);
  // id media yang sedang diganti; null = upload media baru
  const replacing = useRef<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(id: string | null) {
    replacing.current = id;
    if (!input.current) return;
    input.current.multiple = id === null;
    input.current.click();
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    const id = replacing.current;
    setError("");

    startTransition(async () => {
      for (const file of files) {
        let meta: FileMeta | undefined;
        try {
          meta = await upload(file, userId, todoId);
          const result: { error?: string } = id
            ? await replaceMedia(id, meta)
            : await addMedia(todoId, meta);
          if (result.error) throw new Error(result.error);
        } catch (err) {
          // jangan tinggalkan file yatim kalau penyimpanan relasinya gagal
          if (meta) await createClient().storage.from(BUCKET).remove([meta.path]);
          setError(err instanceof Error ? err.message : "Upload gagal");
          return;
        }
      }
    });
  }

  function remove(m: Media) {
    if (!confirm(`Hapus "${m.name}"?`)) return;
    setError("");
    startTransition(async () => {
      const result: { error?: string } = await deleteMedia(m.id);
      if (result.error) setError(result.error);
    });
  }

  const images = media.filter((m) => m.mime_type.startsWith("image/"));
  const files = media.filter((m) => !m.mime_type.startsWith("image/"));
  const actions = (m: Media) => (
    <div className="flex shrink-0 gap-3 text-xs">
      <a className="underline" href={`${m.url}?download`} download>
        Download
      </a>
      <button type="button" className="text-zinc-500" disabled={pending} onClick={() => pick(m.id)}>
        Ganti
      </button>
      <button type="button" className="text-red-600" disabled={pending} onClick={() => remove(m)}>
        Hapus
      </button>
    </div>
  );

  return (
    <div className="space-y-3 pl-7">
      {images.length > 0 && (
        <ul className="space-y-3">
          {images.map((m) => (
            <li key={m.id} className="space-y-1">
              <a href={`${m.url}?v=${encodeURIComponent(m.path)}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- butuh cookie login, tidak bisa lewat image optimizer */}
                <img
                  src={`${m.url}?v=${encodeURIComponent(m.path)}`}
                  alt={m.name}
                  loading="lazy"
                  className="max-h-64 w-full rounded-md bg-zinc-100 object-contain dark:bg-zinc-900"
                />
              </a>
              {actions(m)}
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((m) => (
            <li key={m.id} className="space-y-1 rounded-md bg-zinc-100 px-3 py-2 dark:bg-zinc-900">
              <p className="break-all text-sm">
                {m.name} <span className="text-xs text-zinc-500">({formatSize(m.size)})</span>
              </p>
              {actions(m)}
            </li>
          ))}
        </ul>
      )}

      <input ref={input} type="file" accept={ACCEPT} hidden onChange={onFiles} />
      <button type="button" className="text-xs text-zinc-500 underline" disabled={pending} onClick={() => pick(null)}>
        {pending ? "Memproses..." : "+ Tambah media"}
      </button>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
