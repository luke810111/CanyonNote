"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { verifyOtpAction } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "驗證中…" : "確認登入"}
    </button>
  );
}

export default function VerifyOtpForm({ email }: { email: string }) {
  const [state, formAction] = useActionState(verifyOtpAction, initialAuthActionState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="email" value={email} />

      <div className="space-y-2">
        <label htmlFor="token" className="text-sm font-medium text-[#1F331F]">
          驗證碼
        </label>
        <input
          id="token"
          name="token"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={8}
          required
          autoComplete="one-time-code"
          placeholder="12345678"
          className="w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-center text-xl font-mono tracking-[0.3em] text-[#1F331F] outline-none transition focus:border-[#162417]"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />

      <p className="text-center text-sm text-[#587155]">
        沒收到？{" "}
        <Link href="/auth/login" className="font-semibold text-[#162417] underline underline-offset-2">
          重新輸入 Email
        </Link>
      </p>
    </form>
  );
}
