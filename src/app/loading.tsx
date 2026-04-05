export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F6F4EE]">
      {/* Header — matches card mode header */}
      <header className="border-b border-[#2A3A2A] bg-[#162417] text-[#F2F7EF]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6">
          <p className="text-xs tracking-[0.2em] text-[#9EB89B]">TAIWAN CANYONING ROUTES</p>
          <h1 className="text-2xl font-bold md:text-3xl">建德筆記 CanyonNote</h1>
          <p className="text-sm text-[#C8D7C5]">探索台灣溪谷路線，快速查看 GPX 軌跡與地形資訊。</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-8">
        {/* Skeleton tabs + search row */}
        <div className="mb-6 flex gap-2">
          <div className="h-9 w-24 animate-pulse rounded-full bg-[#DCE7D3]" />
          <div className="h-9 w-24 animate-pulse rounded-full bg-[#EDF3E6]" />
        </div>

        {/* Skeleton card grid — matches CardOverviewGrid */}
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-[#D2D9C8] bg-[#FFFDF7] shadow-sm">
              {/* Header band skeleton */}
              <div className="h-16 w-full animate-pulse bg-[#DCE7D3]" />
              {/* Content skeleton */}
              <div className="space-y-3 px-4 py-4">
                <div className="h-6 w-3/4 animate-pulse rounded bg-[#DCE7D3]" />
                <div className="flex gap-4">
                  <div className="h-4 w-12 animate-pulse rounded bg-[#EDF3E6]" />
                  <div className="h-4 w-16 animate-pulse rounded bg-[#EDF3E6]" />
                  <div className="h-4 w-14 animate-pulse rounded bg-[#EDF3E6]" />
                </div>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
