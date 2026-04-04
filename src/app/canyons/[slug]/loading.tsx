export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F6F4EE] text-[#1D2B1D]">
      <header className="border-b border-[#2A3A2A] bg-[#162417] px-6 py-4 text-[#F2F7EF]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <h1 className="text-lg font-semibold md:text-xl">建德筆記 CanyonNote</h1>
          <div className="h-8 w-24 animate-pulse rounded-md bg-[#1F3220]" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-0 pb-10 md:px-6">
        <div className="h-[70vh] w-full animate-pulse bg-[#DCE7D3] md:mt-6 md:rounded-xl" />
        <div className="space-y-5 px-6 pt-6">
          <div className="h-10 w-2/3 animate-pulse rounded bg-[#DCE7D3]" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-[#DCE7D3]" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
