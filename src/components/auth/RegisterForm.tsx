"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { registerAction } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/types";

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "建立帳號中…" : "建立帳號"}
    </button>
  );
}

type UsernameStatus = "idle" | "checking" | "available" | "taken" | "invalid";

export default function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, initialAuthActionState);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle");
  const [usernameHint, setUsernameHint] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkUsername = useCallback(async (value: string) => {
    const trimmed = value.trim();

    if (trimmed.length < 2) {
      setUsernameStatus(trimmed.length === 0 ? "idle" : "invalid");
      setUsernameHint(trimmed.length === 0 ? null : "至少輸入 2 個字");
      return;
    }

    setUsernameStatus("checking");
    setUsernameHint(null);

    try {
      const res = await fetch(`/api/auth/check-username?name=${encodeURIComponent(trimmed)}`);
      const json = (await res.json()) as { available: boolean; reason: string | null };
      setUsernameStatus(json.available ? "available" : "taken");
      setUsernameHint(json.reason);
    } catch {
      setUsernameStatus("idle");
      setUsernameHint(null);
    }
  }, []);

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => checkUsername(e.target.value), 400);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const usernameBlocked = usernameStatus === "taken" || usernameStatus === "invalid";

  return (
    <form action={formAction} className="space-y-5">
      {/* 顯示名稱 */}
      <div className="space-y-2">
        <label htmlFor="display_name" className="text-sm font-medium text-[#1F331F]">
          顯示名稱
        </label>
        <input
          id="display_name"
          name="display_name"
          type="text"
          required
          autoComplete="nickname"
          onChange={handleUsernameChange}
          className={[
            "w-full rounded-2xl border bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]",
            usernameStatus === "taken" || usernameStatus === "invalid"
              ? "border-[#D2A9A1]"
              : usernameStatus === "available"
                ? "border-[#6aaa6a]"
                : "border-[#9DB69A]",
          ].join(" ")}
        />
        {usernameStatus === "checking" && (
          <p className="text-xs text-[#587155]">檢查中…</p>
        )}
        {usernameStatus === "available" && (
          <p className="text-xs text-[#3a7a3a]">✓ 此名稱可以使用</p>
        )}
        {(usernameStatus === "taken" || usernameStatus === "invalid") && usernameHint && (
          <p className="text-xs text-[#7A2E1F]">✕ {usernameHint}</p>
        )}
      </div>

      {/* Email */}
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

      {/* 密碼 */}
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-[#1F331F]">
          密碼
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          className="w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]"
        />
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
          {state.error}
        </p>
      ) : null}

      <SubmitButton disabled={usernameBlocked} />

      <p className="text-sm text-[#587155]">
        已經有帳號？{" "}
        <Link href="/auth/login" className="font-semibold text-[#162417] underline underline-offset-2">
          回到登入
        </Link>
      </p>
    </form>
  );
}
