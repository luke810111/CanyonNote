"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CanyonNoteLogo from "@/components/brand/CanyonNoteLogo";
import { logoutAction } from "@/lib/auth/actions";

interface DetailHeaderProps {
  authUser: {
    email: string | null;
    displayName: string | null;
  } | null;
}

const navItems = [
  { href: "/?view=cards", label: "卡片總覽" },
  { href: "/?view=map", label: "全域地圖" },
  { href: "/", label: "搜尋路線" },
];

export default function DetailHeader({ authUser }: DetailHeaderProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncLayout = (matches: boolean) => setIsMobile(matches);

    syncLayout(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      syncLayout(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-[#2A3A2A] bg-[#162417]/95 px-4 py-2 text-[#F2F7EF] backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-3">
        <div className="relative">
          <div className="flex shrink-0 items-center gap-1">
            <Link href="/" className="flex items-center gap-1">
              <CanyonNoteLogo />
            </Link>
            {isMobile && (
              <button
                type="button"
                onClick={() => setNavOpen((value) => !value)}
                aria-label="導覽選單"
                className="ml-0.5 text-xs text-[#9DB69A]"
                style={{ transition: "transform 0.2s", display: "inline-block", transform: navOpen ? "rotate(180deg)" : "rotate(0deg)" }}
              >
                ▼
              </button>
            )}
          </div>

          {isMobile && navOpen && (
            <div className="absolute left-0 top-full z-[2000] mt-1 min-w-[132px] rounded-lg border border-[#2A3A2A] bg-[#162417] py-1 shadow-lg">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setNavOpen(false)}
                  className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {!isMobile && (
          <div className="flex gap-2">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full px-4 py-2 text-sm font-medium text-[#9DB69A] transition-colors hover:text-[#F2F7EF]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center" style={{ position: "relative", zIndex: 3000 }}>
          {authUser ? (
            <>
              <button
                onClick={() => setUserMenuOpen((value) => !value)}
                className="flex items-center gap-1.5 rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
              >
                <span>{authUser.displayName || authUser.email || "用戶"}</span>
                <span
                  className="text-[10px]"
                  style={{ display: "inline-block", transition: "transform 0.2s", transform: userMenuOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                >
                  ▼
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-[3000] mt-1 min-w-[120px] rounded-lg border border-[#2A3A2A] bg-[#162417] py-1 shadow-lg">
                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                  >
                    個人頁面
                  </Link>
                  <Link
                    href="/contribute"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-[#9DB69A] hover:text-white"
                  >
                    上傳資料
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="w-full px-4 py-2 text-left text-sm text-[#9DB69A] hover:text-white"
                    >
                      登出
                    </button>
                  </form>
                </div>
              )}
            </>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#F2F7EF] transition hover:bg-[#F2F7EF] hover:text-[#162417] sm:text-sm"
            >
              登入
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
