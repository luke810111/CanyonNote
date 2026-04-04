"use client";

interface StarRatingProps {
  rating: number | null;
  max?: number;
}

export default function StarRating({ rating, max = 5 }: StarRatingProps) {
  if (rating === null) return <span className="text-[#9EB89B]">—</span>;

  const filled = Math.max(0, Math.min(max, Math.round(rating)));
  const empty = max - filled;

  return (
    <span className="inline-flex gap-0.5 text-base leading-none" aria-label={`評分 ${filled}/${max}`}>
      {Array.from({ length: filled }).map((_, i) => (
        <span key={`f-${i}`} className="text-[#FFD700]">★</span>
      ))}
      {Array.from({ length: empty }).map((_, i) => (
        <span key={`e-${i}`} className="text-[#D5DEC9]">☆</span>
      ))}
    </span>
  );
}
