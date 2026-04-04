import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F4EE] text-[#1D2B1D]">
      <h1 className="text-4xl font-bold text-[#1F331F]">404</h1>
      <p className="mt-2 text-[#4E654D]">找不到這條溪谷路線</p>
      <Link
        href="/"
        className="mt-6 rounded-md border border-[#9DB69A] px-4 py-2 text-sm text-[#1D2B1D] hover:bg-[#EDF3E6]"
      >
        回路線列表
      </Link>
    </div>
  );
}
