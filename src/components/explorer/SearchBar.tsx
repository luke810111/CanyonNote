"use client";

interface SearchBarProps {
  query: string;
  onChange: (q: string) => void;
  onSearch?: (q: string) => void;
}

export default function SearchBar({ query, onChange, onSearch }: SearchBarProps) {
  return (
    <div className="relative min-w-0 flex-1 max-w-sm">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9EB89B] text-sm pointer-events-none">
        🔍
      </span>
      <input
        type="text"
        value={query}
        placeholder="搜尋路線名稱…"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSearch?.(query);
        }}
        className="w-full rounded-md border border-[#3A5040] bg-[#1F3220] py-1.5 pl-8 pr-3 text-sm text-[#E7F2E4] placeholder-[#6B7C6A] outline-none focus:border-[#9DB69A] focus:ring-1 focus:ring-[#9DB69A]"
      />
      {query && (
        <button
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9EB89B] hover:text-[#F2F7EF] text-sm"
          aria-label="清除搜尋"
        >
          ×
        </button>
      )}
    </div>
  );
}
