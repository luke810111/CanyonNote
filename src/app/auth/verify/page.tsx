import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import VerifyOtpForm from "./VerifyOtpForm";

export const metadata: Metadata = {
  title: "輸入驗證碼",
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  if (!email) {
    redirect("/auth/login");
  }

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
        <div className="w-full max-w-md rounded-[32px] border border-[#D7DDCF] bg-[#FBFAF6] p-8 shadow-[0_24px_80px_rgba(22,36,23,0.08)]">
          <p className="text-sm font-medium tracking-[0.2em] text-[#587155] uppercase">Email 驗證碼</p>
          <h1 className="mt-3 text-3xl font-semibold text-[#162417]">輸入驗證碼</h1>
          <p className="mt-3 text-sm leading-6 text-[#587155]">
            我們已將 8 位數驗證碼寄到{" "}
            <strong className="text-[#1F331F]">{email}</strong>，
            請查收並輸入於下方。
          </p>

          <div className="mt-8">
            <VerifyOtpForm email={email} />
          </div>
        </div>
      </section>
    </main>
  );
}
