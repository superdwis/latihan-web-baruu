"use client";

import { useState, useTransition } from "react";
import { TodoMedia } from "@/app/components/todo-media";
import type { Media } from "@/lib/media";
import { deleteTodo, toggleTodo, updateTodo } from "@/app/actions/todos";

export type Todo = {
  id: number;
  title: string;
  is_completed: boolean;
  todo_media: Media[];
};

export function TodoItem({ todo, userId }: { todo: Todo; userId: string }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      await updateTodo(todo.id, title);
      setEditing(false);
    });
  }

  return (
    <li className={`space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800 ${pending ? "opacity-50" : ""}`}>
      <div className="flex items-center gap-3">
      <input
        type="checkbox"
        className="size-4"
        aria-label={`Tandai "${todo.title}"`}
        checked={todo.is_completed}
        disabled={pending}
        onChange={(e) => {
          const checked = e.target.checked;
          startTransition(() => toggleTodo(todo.id, checked));
        }}
      />

      {editing ? (
        <form onSubmit={save} className="flex flex-1 items-center gap-2">
          <input
            autoFocus
            required
            maxLength={255}
            aria-label="Edit judul"
            className="min-w-0 flex-1 rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button className="text-sm font-medium" disabled={pending || !title.trim()}>Simpan</button>
          <button type="button" className="text-sm text-zinc-500" onClick={() => setEditing(false)}>Batal</button>
        </form>
      ) : (
        <>
          <span className={`min-w-0 flex-1 break-words text-sm ${todo.is_completed ? "text-zinc-400 line-through" : ""}`}>
            {todo.title}
          </span>
          <button
            className="text-sm text-zinc-500"
            disabled={pending}
            onClick={() => { setTitle(todo.title); setEditing(true); }}
          >
            Edit
          </button>
          <button
            className="text-sm text-red-600"
            disabled={pending}
            onClick={() => {
              if (confirm("Hapus todo ini beserta semua medianya?")) startTransition(() => deleteTodo(todo.id));
            }}
          >
            Hapus
          </button>
        </>
      )}
      </div>
      <TodoMedia todoId={todo.id} userId={userId} media={todo.todo_media} />
    </li>
  );
}
