"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, type AuthState } from "@/app/actions/auth";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-300";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isLogin ? login : register,
    {},
  );

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-center text-2xl font-semibold">
          {isLogin ? "Login" : "Daftar akun"}
        </h1>

        <form action={action} className="space-y-4">
          {!isLogin && (
            <label className="block space-y-1 text-sm">
              <span>Nama</span>
              <input className={input} name="name" required autoComplete="name" />
            </label>
          )}
          <label className="block space-y-1 text-sm">
            <span>Email</span>
            <input className={input} name="email" type="email" required autoComplete="email" defaultValue={state.email} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Password</span>
            <input className={input} name="password" type="password" required minLength={6} autoComplete={isLogin ? "current-password" : "new-password"} />
          </label>

          {state.error && (
            <p role="alert" className="text-sm text-red-600">{state.error}</p>
          )}
          {state.message && (
            <p role="status" className="text-sm text-green-600">{state.message}</p>
          )}

          <button
            disabled={pending}
            className="w-full rounded-lg bg-zinc-900 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {pending ? "Memproses..." : isLogin ? "Login" : "Daftar"}
          </button>
        </form>

        <p className="text-center text-sm text-zinc-500">
          {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
          <Link className="underline" href={isLogin ? "/register" : "/login"}>
            {isLogin ? "Daftar" : "Login"}
          </Link>
        </p>
      </div>
    </main>
  );
}
