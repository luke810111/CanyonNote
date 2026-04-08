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
      className="rounded-full bg-[#162417] px-4 py-2 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:opacity-60"
    >
      {pending ? "儲存中…" : "儲存"}
    </button>
  );
}

export default function EditDisplayNameForm({ currentName }: { currentName: string }) {
  const [state, formAction] = useActionState(updateDisplayNameAction, initialAuthActionState);

  return (
    <form action={formAction} className="flex items-center gap-3">
      <input
        name="display_name"
        type="text"
        required
        maxLength={50}
        defaultValue={currentName}
        className="rounded-2xl border border-[#9DB69A] bg-white px-4 py-2 text-sm text-[#1F331F] outline-none transition focus:border-[#162417]"
      />
      <SubmitButton />
      {state.error && (
        <span className="text-sm text-[#7A2E1F]">{state.error}</span>
      )}
    </form>
  );
}
