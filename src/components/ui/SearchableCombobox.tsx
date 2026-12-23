"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Artwork } from "@/components/ui/Artwork";

export interface ComboboxOption {
  value: string;
  label: string;
  sublabel?: string;
  meta?: string;
  artwork?: {
    variant: "track" | "artist";
    name: string;
    artist?: string;
    uri?: string | null;
  };
}

interface SearchableComboboxProps {
  label?: string;
  placeholder?: string;
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SearchableCombobox({
  label,
  placeholder = "Search…",
  options,
  value,
  onChange,
  className = "",
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 60);
    return options
      .filter(
        (o) =>
          o.label.toLowerCase().includes(q) ||
          (o.sublabel && o.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 60);
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.1] bg-[#16161A] px-3.5 py-2.5 text-left text-sm transition-colors hover:border-white/[0.2]"
      >
        <div className="min-w-0 flex-1">
          {selected ? (
            <div className="flex items-center gap-2">
              {selected.artwork && (
                <Artwork
                  variant={selected.artwork.variant}
                  size="xs"
                  name={selected.artwork.name}
                  artist={selected.artwork.artist}
                  uri={selected.artwork.uri}
                  eager
                />
              )}
              <span className="truncate font-medium text-[#FAFAFA]">
                {selected.label}
              </span>
              {selected.sublabel && (
                <span className="truncate text-xs text-[#71717A]">
                  {selected.sublabel}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[#71717A]">{placeholder}</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {selected && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="rounded p-0.5 text-[#71717A] hover:bg-white/[0.08] hover:text-[#FAFAFA]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[#71717A] transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-white/[0.12] bg-[#16161A] shadow-2xl shadow-black/60">
          <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent text-sm text-[#FAFAFA] placeholder-[#71717A] outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-[#71717A]">
                No matches found.
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? "bg-[#22E58B]/12 text-[#22E58B]"
                        : "text-[#FAFAFA] hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {opt.artwork && (
                        <Artwork
                          variant={opt.artwork.variant}
                          size="xs"
                          name={opt.artwork.name}
                          artist={opt.artwork.artist}
                          uri={opt.artwork.uri}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="truncate text-xs text-[#71717A]">
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {opt.meta && (
                        <span className="tabular-nums text-[11px] text-[#71717A]">
                          {opt.meta}
                        </span>
                      )}
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
