import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "登入",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#1F331F]">
      <header className="border-b border-[#233223] bg-[#162417] px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold tracking-[0.08em] text-[#F6F4EE] uppercase">
            CanyonNote
          </Link>
          <Link href="/" className="text-sm text-[#9DB69A] transition hover:text-[#F6F4EE]">
            返回首頁
          </Link>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#D7DDCF] bg-[#FBFAF6] p-8 shadow-[0_24px_80px_rgba(22,36,23,0.08)]">
          <p className="text-sm font-medium tracking-[0.2em] text-[#587155] uppercase">Magic Link</p>
          <h1 className="mt-3 text-3xl font-semibold text-[#162417]">登入 CanyonNote</h1>
          <p className="mt-3 text-sm leading-6 text-[#587155]">
            輸入 Email，我們會寄出一封登入連結，點擊後即可完成登入，不需密碼。
            <br />
            <span className="text-[#9DB69A]">第一次使用？直接輸入 Email 即可完成註冊。</span>
          </p>

          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
