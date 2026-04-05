interface CanyonNoteLogoProps {
  className?: string;
}

export default function CanyonNoteLogo({ className }: CanyonNoteLogoProps) {
  return (
    <div className={`flex flex-col leading-none select-none ${className ?? ""}`}>
      <span
        style={{ letterSpacing: "0.04em" }}
        className="text-sm font-bold text-[#4DC8F0]"
      >
        建德筆記
      </span>
      <span
        style={{ letterSpacing: "0.18em", fontSize: "9px" }}
        className="font-bold text-[#9DB69A] mt-[1px]"
      >
        CANYONNOTE
      </span>
    </div>
  );
}
