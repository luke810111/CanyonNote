import type { Metadata } from "next";
import Link from "next/link";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "註冊",
};

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-[#F6F4EE] text-[#1F331F]">
      <header className="border-b border-[#233223] bg-[#162417] px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold tracking-[0.08em] text-[#F6F4EE] uppercase">
            CanyonNote
          </Link>
          <Link href="/auth/login" className="text-sm text-[#9DB69A] transition hover:text-[#F6F4EE]">
            已有帳號？去登入
          </Link>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-6xl items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#D7DDCF] bg-[#FBFAF6] p-8 shadow-[0_24px_80px_rgba(22,36,23,0.08)]">
          <p className="text-sm font-medium tracking-[0.2em] text-[#587155] uppercase">Email Auth</p>
          <h1 className="mt-3 text-3xl font-semibold text-[#162417]">建立 CanyonNote 帳號</h1>
          <p className="mt-3 text-sm leading-6 text-[#587155]">
            建立你的顯示名稱、Email 與密碼，送出後會直接回到首頁。
          </p>

          <div className="mt-8">
            <RegisterForm />
          </div>
        </div>
      </section>
    </main>
  );
}
