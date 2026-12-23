"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  FileArchive,
  FileJson,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Upload,
  AlertCircle,
} from "lucide-react";
import type { WorkerProgressMessage } from "@/types/spotify";

interface UploadLandingProps {
  onFilesSelected: (files: File[]) => void;
  onStartDemo: () => void;
  progress: WorkerProgressMessage | null;
  error: string | null;
  isProcessing: boolean;
  legacyUpgradeMessage?: string | null;
}

const WAVE_BARS = [24, 48, 32, 64, 44, 72, 36, 56, 28, 60, 40, 52, 26, 46, 34];

const STAGES: Array<{ key: WorkerProgressMessage["stage"]; label: string }> = [
  { key: "extracting", label: "Extracting ZIP" },
  { key: "parsing", label: "Parsing JSON" },
  { key: "aggregating", label: "Building Stats" },
  { key: "ready", label: "Ready" },
];

export function UploadLanding({
  onFilesSelected,
  onStartDemo,
  progress,
  error,
  isProcessing,
  legacyUpgradeMessage,
}: UploadLandingProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      if (isProcessing) return;
      const files = Array.from(e.dataTransfer.files).filter((f) => {
        const lower = f.name.toLowerCase();
        return lower.endsWith(".zip") || lower.endsWith(".json");
      });
      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [isProcessing, onFilesSelected]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) onFilesSelected(files);
    e.target.value = "";
  };

  const activeStageIndex = progress
    ? STAGES.findIndex((s) => s.key === progress.stage)
    : -1;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Subtle animated concentric telemetry rings */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
      >
        {[420, 680, 940].map((size, i) => (
          <motion.div
            key={size}
            className="absolute rounded-full border border-white/[0.04]"
            style={{ width: size, height: size }}
            animate={{
              scale: [1, 1.04, 1],
              opacity: [0.35, 0.7, 0.35],
            }}
            transition={{
              duration: 7 + i * 2.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 1.1,
            }}
          />
        ))}
        <div
          className="absolute h-[520px] w-[520px] rounded-full opacity-20 blur-[120px]"
          style={{
            background:
              "radial-gradient(circle, rgba(34,229,139,0.28) 0%, rgba(9,9,11,0) 70%)",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-2xl"
      >
        {/* Brand + Waveform */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-5 flex h-10 items-end gap-1">
            {WAVE_BARS.map((h, i) => (
              <motion.span
                key={i}
                className="w-[3px] rounded-full bg-[#22E58B]"
                style={{ opacity: 0.35 + (h / 72) * 0.65 }}
                animate={{
                  height: [h * 0.3, h * 0.52, h * 0.25],
                }}
                transition={{
                  duration: 1.6 + (i % 5) * 0.28,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.08,
                }}
              />
            ))}
          </div>

          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-[11px] font-medium tracking-wide text-[#A1A1AA]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#22E58B]" />
            100% client-side telemetry · IP addresses dropped on read
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl">
            Wavelength
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Drop your Spotify Extended Streaming History to uncover obsessions,
            skip graveyards, listening eras, and structured AI insights.
          </p>
        </div>

        {/* Legacy v1 upgrade notice */}
        {legacyUpgradeMessage && !isProcessing && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/10 px-4 py-3 text-xs text-[#FCD38D]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
            <span>{legacyUpgradeMessage}</span>
          </div>
        )}

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isProcessing) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (!isProcessing) inputRef.current?.click();
          }}
          className={`group relative overflow-hidden rounded-3xl border p-8 text-center transition-all duration-300 sm:p-10 ${
            isProcessing
              ? "cursor-default border-[#22E58B]/30 bg-[#111114]"
              : dragging
              ? "scale-[1.01] cursor-copy border-[#22E58B] bg-[#22E58B]/[0.06] shadow-[0_0_48px_rgba(34,229,139,0.18)]"
              : "cursor-pointer border-dashed border-white/[0.16] bg-[#111114]/90 hover:border-[#22E58B]/60 hover:bg-[#141418]"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".zip,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <AnimatePresence mode="wait">
            {isProcessing && progress ? (
              <motion.div
                key="processing"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-6"
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="text-sm font-semibold text-[#FAFAFA]">
                    {progress.message}
                  </div>
                  <div className="tabular-nums text-xs text-[#71717A]">
                    {progress.recordsProcessed
                      ? `${progress.recordsProcessed.toLocaleString()} rows scanned`
                      : "Processing inside Web Worker…"}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mx-auto max-w-md space-y-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      className="h-full rounded-full bg-[#22E58B]"
                      initial={{ width: "0%" }}
                      animate={{ width: `${Math.max(4, progress.percent)}%` }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    {STAGES.map((st, idx) => {
                      const done = idx < activeStageIndex;
                      const active = idx === activeStageIndex;
                      return (
                        <span
                          key={st.key}
                          className={`font-medium transition-colors ${
                            active
                              ? "text-[#22E58B]"
                              : done
                              ? "text-[#FAFAFA]"
                              : "text-[#71717A]"
                          }`}
                        >
                          {st.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex flex-col items-center"
              >
                <div
                  className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-300 ${
                    dragging
                      ? "border-[#22E58B] bg-[#22E58B]/15 text-[#22E58B]"
                      : "border-white/[0.1] bg-white/[0.04] text-[#FAFAFA] group-hover:border-[#22E58B]/40 group-hover:text-[#22E58B]"
                  }`}
                >
                  <Upload className="h-6 w-6" />
                </div>
                <div className="text-base font-semibold text-[#FAFAFA]">
                  Drop your Spotify <span className="text-[#22E58B]">.zip</span>{" "}
                  or audio <span className="text-[#22E58B]">.json</span> files
                </div>
                <p className="mt-1.5 text-xs text-[#71717A]">
                  Handles 40k–100k+ rows smoothly off the main thread. Click to
                  browse files.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                    <FileArchive className="h-3 w-3 text-[#22E58B]" /> Full Export .zip
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                    <FileJson className="h-3 w-3 text-[#A1A1AA]" /> Streaming_History_Audio_*.json
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                    <Lock className="h-3 w-3 text-[#A1A1AA]" /> Stored only in IndexedDB
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error Banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 px-4 py-3 text-xs text-[#FF9E9E]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B6B]" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Demo Mode CTA */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#111114]/80 px-5 py-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#FAFAFA] sm:justify-start">
              <Sparkles className="h-4 w-4 text-[#22E58B]" />
              Don&apos;t have your export yet?
            </div>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Explore every chart, racing timeline, and AI Studio card with
              realistic sample data (2022–2026).
            </p>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onStartDemo}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#22E58B] px-4 py-2.5 text-xs font-bold text-[#09090B] transition-all hover:brightness-110 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Explore Demo Mode
          </button>
        </div>
      </motion.div>
    </div>
  );
}
