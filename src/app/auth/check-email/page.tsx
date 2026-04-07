import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "查收信箱",
};

export default function CheckEmailPage() {
  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#1F331F]">
      <header className="border-b border-[#233223] bg-[#162417] px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold tracking-[0.08em] text-[#F6F4EE] uppercase">
            CanyonNote
          </Link>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#D7DDCF] bg-[#FBFAF6] p-8 shadow-[0_24px_80px_rgba(22,36,23,0.08)] text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF0E8]">
            <svg
              className="h-8 w-8 text-[#162417]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
              />
            </svg>
          </div>

          <p className="text-sm font-medium tracking-[0.2em] text-[#587155] uppercase">Magic Link</p>
          <h1 className="mt-3 text-2xl font-semibold text-[#162417]">請查收信箱</h1>
          <p className="mt-3 text-sm leading-6 text-[#587155]">
            我們已寄出登入連結，點擊信件中的連結即可完成登入。
            <br />
            連結有效期限為 <strong className="text-[#1F331F]">1 小時</strong>。
          </p>

          <p className="mt-8 text-sm text-[#587155]">
            沒有收到信？{" "}
            <Link
              href="/auth/login"
              className="font-semibold text-[#162417] underline underline-offset-2"
            >
              重新輸入 Email
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
