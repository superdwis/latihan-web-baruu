"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { addTodo } from "@/app/actions/todos";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
    >
      Tambah
    </button>
  );
}

export function AddTodo() {
  const ref = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={ref}
      className="flex gap-2"
      action={async (formData) => {
        if (!String(formData.get("title") ?? "").trim()) return;
        await addTodo(formData);
        ref.current?.reset();
      }}
    >
      <input
        name="title"
        required
        maxLength={255}
        placeholder="Apa yang mau dikerjakan?"
        aria-label="Todo baru"
        className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-300"
      />
      <Submit />
    </form>
  );
}
