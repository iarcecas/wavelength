"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useArtwork } from "@/hooks/useArtwork";
import { hashColor } from "@/lib/format";

export type ArtworkSize = "xs" | "sm" | "md" | "lg" | "hero";

interface ArtworkProps {
  variant: "track" | "artist";
  size?: ArtworkSize;
  name: string;
  artist?: string;
  uri?: string | null;
  eager?: boolean;
  hoverZoom?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  ArtworkSize,
  { box: string; text: string; radiusTrack: string }
> = {
  xs: { box: "h-6 w-6", text: "text-[9px]", radiusTrack: "rounded-md" },
  sm: { box: "h-8 w-8", text: "text-[10px]", radiusTrack: "rounded-lg" },
  md: { box: "h-10 w-10", text: "text-xs", radiusTrack: "rounded-lg" },
  lg: { box: "h-14 w-14", text: "text-sm", radiusTrack: "rounded-xl" },
  hero: { box: "h-24 w-24", text: "text-2xl", radiusTrack: "rounded-2xl" },
};

function getInitials(name: string): string {
  const cleaned = name
    .replace(/[()[\]{}.,!?]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return "?";
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[1][0]}`.toUpperCase();
}

export function Artwork({
  variant,
  size = "md",
  name,
  artist,
  uri,
  eager = false,
  hoverZoom = false,
  className = "",
}: ArtworkProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(eager);
  const [imgLoadedUrl, setImgLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (eager || inView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "140px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [eager, inView]);

  const { url, loading } = useArtwork({
    variant,
    name,
    artist,
    uri,
    size: size === "hero" ? "xl" : "md",
    enabled: inView,
  });

  const cfg = SIZE_CLASSES[size];
  const shape = variant === "artist" ? "rounded-full" : cfg.radiusTrack;
  const tint = hashColor(variant === "artist" ? artist ?? name : `${name} ${artist ?? ""}`);
  const initials = getInitials(name);
  const showImg = Boolean(url && url !== failedUrl);
  const isImgLoaded = showImg && imgLoadedUrl === url;

  return (
    <div
      ref={containerRef}
      className={`relative shrink-0 overflow-hidden border border-white/[0.1] bg-[#16161A] ${cfg.box} ${shape} ${className}`}
      style={{
        backgroundImage: `linear-gradient(135deg, ${tint}28 0%, #16161A 68%, #0E0E11 100%)`,
      }}
      aria-label={name}
    >
      {/* Fallback Monogram Tile */}
      {!isImgLoaded && (
        <div
          className={`absolute inset-0 flex items-center justify-center font-bold tracking-tight text-white/75 select-none ${cfg.text} ${
            loading ? "skeleton-shimmer" : ""
          }`}
        >
          {!loading && initials}
        </div>
      )}

      {/* Real Artwork */}
      {showImg && (
        <motion.img
          key={url}
          src={url!}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          initial={{ opacity: 0 }}
          animate={{ opacity: isImgLoaded ? 1 : 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          onLoad={() => setImgLoadedUrl(url)}
          onError={() => setFailedUrl(url)}
          className={`h-full w-full object-cover ${
            hoverZoom ? "transition-transform duration-300 group-hover:scale-105" : ""
          }`}
        />
      )}
    </div>
  );
}
