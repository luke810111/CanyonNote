"use client";

import { useEffect, useRef, useState } from "react";

import { TILE_LAYER_LIST, TILE_LAYERS, type TileLayerId } from "@/lib/tile-layers";

interface MapLayerControlProps {
  value: TileLayerId;
  onChange: (id: TileLayerId) => void;
}

export default function MapLayerControl({ value, onChange }: MapLayerControlProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative z-[1000]">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-md border border-[#D2D9C8] bg-white px-3 py-1.5 text-sm font-medium text-[#2A3A2A] shadow-md transition-colors hover:bg-[#F6F4EE]"
      >
        <span>{TILE_LAYERS[value].label}</span>
        <span
          className="text-[10px] text-[#6B7C6A] transition-transform"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          ▼
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-40 overflow-hidden rounded-md border border-[#D2D9C8] bg-white py-1 shadow-lg">
          {TILE_LAYER_LIST.map((layer) => (
            <button
              key={layer.id}
              onClick={() => {
                onChange(layer.id);
                setOpen(false);
              }}
              className={`w-full px-3 py-1.5 text-left text-sm transition-colors ${
                value === layer.id
                  ? "bg-[#EDF3E6] font-medium text-[#1D2B1D]"
                  : "text-[#3E4E3D] hover:bg-[#F6F4EE]"
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
