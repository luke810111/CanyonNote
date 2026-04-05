"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/types";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "登入中…" : "登入"}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialAuthActionState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-[#1F331F]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-[#1F331F]">
          密碼
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />

      <p className="text-sm text-[#587155]">
        還沒有帳號？{" "}
        <Link href="/auth/register" className="font-semibold text-[#162417] underline underline-offset-2">
          註冊新帳號
        </Link>
      </p>
    </form>
  );
}
