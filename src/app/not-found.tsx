import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F4EE] px-6 text-center text-[#1D2B1D]">
      <p className="text-xs tracking-[0.2em] text-[#9EB89B]">404</p>
      <h1 className="text-2xl font-bold text-[#1F331F]">頁面不存在</h1>
      <p className="max-w-xs text-sm text-[#4E654D]">
        找不到你要找的路線或頁面。可能是連結錯誤，或這條溪谷尚未建立資料。
      </p>
      <Link
        href="/"
        className="mt-4 rounded-md border border-[#9DB69A] px-4 py-2 text-sm text-[#1D2B1D] hover:bg-[#EDF3E6]"
      >
        回路線列表
      </Link>
    </div>
  );
}
