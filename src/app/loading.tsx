export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F6F4EE]">
      <header className="border-b border-[#2A3A2A] bg-[#162417] text-[#F2F7EF]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6">
          <p className="text-xs tracking-[0.2em] text-[#9EB89B]">TAIWAN CANYONING ROUTES</p>
          <h1 className="text-2xl font-bold md:text-3xl">建德筆記 CanyonNote</h1>
          <p className="text-sm text-[#C8D7C5]">探索台灣溪谷路線，快速查看 GPX 軌跡與地形資訊。</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-8">
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-[#D2D9C8] bg-[#FFFDF7] shadow-sm">
              <div className="h-48 w-full animate-pulse bg-[#DCE7D3]" />
              <div className="space-y-3 px-4 py-4">
                <div className="h-6 w-3/4 animate-pulse rounded bg-[#DCE7D3]" />
                <div className="h-12 animate-pulse rounded-lg bg-[#EDF3E6]" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-[#DCE7D3]" />
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
