"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updateDisplayNameAction } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/types";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "儲存中…" : "儲存並繼續"}
    </button>
  );
}

export default function SetupProfileForm() {
  const [state, formAction] = useActionState(updateDisplayNameAction, initialAuthActionState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="display_name" className="text-sm font-medium text-[#1F331F]">
          顯示名稱
        </label>
        <input
          id="display_name"
          name="display_name"
          type="text"
          required
          maxLength={50}
          autoComplete="nickname"
          placeholder="例如：溪降愛好者"
          className="w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
