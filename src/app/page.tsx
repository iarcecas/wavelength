"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  WorkerOutgoingMessage,
  WorkerProgressMessage,
} from "@/types/spotify";
import type {
  ExcludedTrackEntry,
  UserListeningSummaryV1,
} from "@/types/summary";
import {
  clearAiCache,
  clearSummary,
  hasStoredJsonFiles,
  loadSummary,
  saveStoredJsonFiles,
  saveSummary,
} from "@/lib/storage";
import { generateDemoDataset } from "@/lib/demoData";
import { UploadLanding } from "@/components/UploadLanding";
import { DashboardShell } from "@/components/DashboardShell";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [summary, setSummary] = useState<UserListeningSummaryV1 | null>(null);
  const [hasStoredFiles, setHasStoredFiles] = useState(false);
  const [legacyUpgradeMessage, setLegacyUpgradeMessage] = useState<string | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecomputing, setIsRecomputing] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [recomputeError, setRecomputeError] = useState<string | null>(null);
  const [progress, setProgress] = useState<WorkerProgressMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadSummary(), hasStoredJsonFiles()]).then(
      async ([{ summary: saved, legacyMeta }, filesExist]) => {
        if (!active) return;
        if (saved) {
          setSummary(saved);
          setHasStoredFiles(filesExist);
          setHydrated(true);
          return;
        }

        if (legacyMeta) {
          if (legacyMeta.isDemo) {
            const { summary: demoSummary, storedFiles } = generateDemoDataset();
            await Promise.all([
              saveSummary(demoSummary),
              saveStoredJsonFiles(storedFiles),
            ]);
            if (!active) return;
            setSummary(demoSummary);
            setHasStoredFiles(true);
            setHydrated(true);
            return;
          }

          if (filesExist) {
            // Seamlessly upgrade v1 -> v2 from already-stored IP-stripped JSON files
            const worker = new Worker(
              new URL("../workers/spotifyParser.worker.ts", import.meta.url),
              { type: "module" }
            );
            workerRef.current = worker;
            worker.onmessage = async (event: MessageEvent<WorkerOutgoingMessage>) => {
              const msg = event.data;
              if (msg.type === "result") {
                await saveSummary(msg.summary);
                if (!active) {
                  worker.terminate();
                  return;
                }
                setSummary(msg.summary);
                setHasStoredFiles(true);
                setHydrated(true);
                worker.terminate();
              } else if (msg.type === "error") {
                worker.terminate();
                if (!active) return;
                setLegacyUpgradeMessage(
                  `Wavelength upgraded to v2 with Deep Cuts. Please re-drop "${legacyMeta.sourceName}" to compute the new analytics.`
                );
                setHydrated(true);
              }
            };
            worker.onerror = () => {
              worker.terminate();
              if (!active) return;
              setLegacyUpgradeMessage(
                `Wavelength upgraded to v2 with Deep Cuts. Please re-drop "${legacyMeta.sourceName}" to compute the new analytics.`
              );
              setHydrated(true);
            };
            worker.postMessage({
              type: "recompute",
              excludedTracks: legacyMeta.excludedTracks,
              excludedArtists: legacyMeta.excludedArtists,
              sourceName: legacyMeta.sourceName,
              isDemo: false,
            });
            return;
          }

          setLegacyUpgradeMessage(
            `Wavelength upgraded to v2 with Deep Cuts. Please re-drop "${legacyMeta.sourceName}" to unlock sessions, travel eras, album depth, and Wrapped Blind Spot.`
          );
        }

        setHasStoredFiles(filesExist);
        setHydrated(true);
      }
    );
    return () => {
      active = false;
      workerRef.current?.terminate();
    };
  }, []);

  const handleFilesSelected = useCallback((files: File[]) => {
    workerRef.current?.terminate();
    setSummary(null);
    setError(null);
    setRecomputeError(null);
    setIsProcessing(true);
    setProgress({
      type: "progress",
      stage: "extracting",
      message: "Starting local Web Worker…",
      percent: 4,
    });

    const worker = new Worker(
      new URL("../workers/spotifyParser.worker.ts", import.meta.url),
      { type: "module" }
    );
    workerRef.current = worker;

    worker.onmessage = async (event: MessageEvent<WorkerOutgoingMessage>) => {
      const msg = event.data;
      if (msg.type === "progress") {
        setProgress(msg);
      } else if (msg.type === "error") {
        setError(msg.message);
        setIsProcessing(false);
        setProgress(null);
        worker.terminate();
      } else if (msg.type === "result") {
        clearAiCache();
        await saveSummary(msg.summary);
        const storedOk = await hasStoredJsonFiles();
        setHasStoredFiles(storedOk);
        setLegacyUpgradeMessage(null);
        setSummary(msg.summary);
        setIsProcessing(false);
        setProgress(null);
        worker.terminate();
      }
    };

    worker.onerror = (err) => {
      setError(err.message || "Web Worker failed while parsing your files.");
      setIsProcessing(false);
      setProgress(null);
      worker.terminate();
    };

    let savedGapMinutes: number | undefined;
    try {
      const raw = window.localStorage.getItem("wavelength-session-gap-min");
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
          savedGapMinutes = Math.round(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }

    worker.postMessage({
      type: "parse",
      files,
      sessionGapMinutes: savedGapMinutes,
    });
  }, []);

  const handleStartDemo = useCallback(async () => {
    setError(null);
    setRecomputeError(null);
    setIsProcessing(true);
    setProgress({
      type: "progress",
      stage: "aggregating",
      message: "Generating realistic demo listening telemetry…",
      percent: 65,
    });

    // Yield one frame so the progress bar animates smoothly
    await new Promise((r) => setTimeout(r, 80));
    const { summary: demoSummary, storedFiles } = generateDemoDataset();
    clearAiCache();
    const [, filesSaved] = await Promise.all([
      saveSummary(demoSummary),
      saveStoredJsonFiles(storedFiles),
    ]);
    setHasStoredFiles(filesSaved);
    setLegacyUpgradeMessage(null);
    setSummary(demoSummary);
    setIsProcessing(false);
    setProgress(null);
  }, []);

  const recomputeWithExcluded = useCallback(
    (
      currentSummary: UserListeningSummaryV1,
      nextExcludedTracks: ExcludedTrackEntry[],
      nextExcludedArtists: string[],
      didRetryDemo = false,
      sessionGapMinutes?: number
    ): Promise<boolean> => {
      const effectiveGapMinutes =
        sessionGapMinutes ??
        currentSummary.slices.valid30s.all.deepCuts.sessions.thresholdMinutes ??
        15;
      return new Promise((resolve) => {
        workerRef.current?.terminate();
        setIsRecomputing(true);
        setRecomputeError(null);

        const worker = new Worker(
          new URL("../workers/spotifyParser.worker.ts", import.meta.url),
          { type: "module" }
        );
        workerRef.current = worker;

        worker.onmessage = async (event: MessageEvent<WorkerOutgoingMessage>) => {
          const msg = event.data;
          if (msg.type === "result") {
            clearAiCache();
            await saveSummary(msg.summary);
            setHasStoredFiles(true);
            setSummary(msg.summary);
            setIsRecomputing(false);
            worker.terminate();
            resolve(true);
          } else if (msg.type === "error") {
            worker.terminate();
            if (
              msg.message === "MISSING_FILES" &&
              currentSummary.isDemo &&
              !didRetryDemo
            ) {
              const { storedFiles } = generateDemoDataset();
              await saveStoredJsonFiles(storedFiles);
              const ok = await recomputeWithExcluded(
                currentSummary,
                nextExcludedTracks,
                nextExcludedArtists,
                true,
                effectiveGapMinutes
              );
              resolve(ok);
              return;
            }
            if (msg.message === "MISSING_FILES") {
              setHasStoredFiles(false);
            }
            setRecomputeError(
              msg.message === "MISSING_FILES"
                ? "Please re-import your Spotify .zip or .json files once so songs or artists can be removed from the JSON files."
                : msg.message
            );
            setIsRecomputing(false);
            resolve(false);
          }
        };

        worker.onerror = (err) => {
          setRecomputeError(
            err.message || "Failed to recalculate stats from JSON files."
          );
          setIsRecomputing(false);
          worker.terminate();
          resolve(false);
        };

        worker.postMessage({
          type: "recompute",
          excludedTracks: nextExcludedTracks,
          excludedArtists: nextExcludedArtists,
          sourceName: currentSummary.sourceName,
          isDemo: currentSummary.isDemo,
          sessionGapMinutes: effectiveGapMinutes,
        });
      });
    },
    []
  );

  const handleExcludeTrack = useCallback(
    async (track: ExcludedTrackEntry): Promise<boolean> => {
      if (!summary) return false;
      const existingTracks = summary.excludedTracks ?? [];
      const existingArtists = summary.excludedArtists ?? [];
      if (existingTracks.some((t) => t.key === track.key)) return false;
      return recomputeWithExcluded(
        summary,
        [...existingTracks, track],
        existingArtists
      );
    },
    [summary, recomputeWithExcluded]
  );

  const handleRestoreTrack = useCallback(
    async (trackKey: string): Promise<boolean> => {
      if (!summary) return false;
      const existingTracks = summary.excludedTracks ?? [];
      const existingArtists = summary.excludedArtists ?? [];
      const next = existingTracks.filter((t) => t.key !== trackKey);
      return recomputeWithExcluded(summary, next, existingArtists);
    },
    [summary, recomputeWithExcluded]
  );

  const handleExcludeArtist = useCallback(
    async (artistName: string): Promise<boolean> => {
      if (!summary) return false;
      const existingTracks = summary.excludedTracks ?? [];
      const existingArtists = summary.excludedArtists ?? [];
      if (
        existingArtists.some(
          (a) => a.trim().toLowerCase() === artistName.trim().toLowerCase()
        )
      ) {
        return false;
      }
      return recomputeWithExcluded(summary, existingTracks, [
        ...existingArtists,
        artistName,
      ]);
    },
    [summary, recomputeWithExcluded]
  );

  const handleRestoreArtist = useCallback(
    async (artistName: string): Promise<boolean> => {
      if (!summary) return false;
      const existingTracks = summary.excludedTracks ?? [];
      const existingArtists = summary.excludedArtists ?? [];
      const next = existingArtists.filter(
        (a) => a.trim().toLowerCase() !== artistName.trim().toLowerCase()
      );
      return recomputeWithExcluded(summary, existingTracks, next);
    },
    [summary, recomputeWithExcluded]
  );

  const handleRestoreAllTracks = useCallback(async (): Promise<boolean> => {
    if (!summary) return false;
    return recomputeWithExcluded(summary, [], []);
  }, [summary, recomputeWithExcluded]);

  const handleApplyExclusions = useCallback(
    async (
      nextTracks: ExcludedTrackEntry[],
      nextArtists: string[]
    ): Promise<boolean> => {
      if (!summary) return false;
      return recomputeWithExcluded(summary, nextTracks, nextArtists);
    },
    [summary, recomputeWithExcluded]
  );

  const handleChangeSessionGap = useCallback(
    async (minutes: number): Promise<boolean> => {
      if (!summary) return false;
      const clamped = Math.min(180, Math.max(1, Math.round(minutes)));
      try {
        window.localStorage.setItem(
          "wavelength-session-gap-min",
          String(clamped)
        );
      } catch {
        // Ignore storage errors
      }
      return recomputeWithExcluded(
        summary,
        summary.excludedTracks ?? [],
        summary.excludedArtists ?? [],
        false,
        clamped
      );
    },
    [summary, recomputeWithExcluded]
  );

  const handleExportCleanedZip = useCallback(() => {
    if (!summary) return;
    setIsExportingZip(true);
    setRecomputeError(null);

    const worker = new Worker(
      new URL("../workers/spotifyParser.worker.ts", import.meta.url),
      { type: "module" }
    );

    worker.onmessage = (event: MessageEvent<WorkerOutgoingMessage>) => {
      const msg = event.data;
      if (msg.type === "export_zip") {
        const url = URL.createObjectURL(msg.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = msg.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setIsExportingZip(false);
        worker.terminate();
      } else if (msg.type === "error") {
        setRecomputeError(
          msg.message === "MISSING_FILES"
            ? "Please re-import your Spotify .zip or .json files once to export cleaned JSON."
            : msg.message
        );
        setIsExportingZip(false);
        worker.terminate();
      }
    };

    worker.onerror = (err) => {
      setRecomputeError(err.message || "Failed to export cleaned ZIP.");
      setIsExportingZip(false);
      worker.terminate();
    };

    worker.postMessage({
      type: "export_cleaned_zip",
      excludedTracks: summary.excludedTracks ?? [],
      excludedArtists: summary.excludedArtists ?? [],
    });
  }, [summary]);

  const handleUploadNew = useCallback(() => {
    setSummary(null);
    setError(null);
    setRecomputeError(null);
    setProgress(null);
  }, []);

  const handleClearData = useCallback(async () => {
    await clearSummary();
    setSummary(null);
    setHasStoredFiles(false);
    setError(null);
    setRecomputeError(null);
    setProgress(null);
  }, []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#22E58B]/30 border-t-[#22E58B]" />
      </div>
    );
  }

  if (!summary) {
    return (
      <UploadLanding
        onFilesSelected={handleFilesSelected}
        onStartDemo={handleStartDemo}
        progress={progress}
        error={error}
        isProcessing={isProcessing}
        legacyUpgradeMessage={legacyUpgradeMessage}
      />
    );
  }

  return (
    <DashboardShell
      summary={summary}
      hasStoredFiles={hasStoredFiles}
      isRecomputing={isRecomputing}
      isExportingZip={isExportingZip}
      recomputeError={recomputeError}
      onClearRecomputeError={() => setRecomputeError(null)}
      onExcludeTrack={handleExcludeTrack}
      onRestoreTrack={handleRestoreTrack}
      onExcludeArtist={handleExcludeArtist}
      onRestoreArtist={handleRestoreArtist}
      onRestoreAllTracks={handleRestoreAllTracks}
      onApplyExclusions={handleApplyExclusions}
      onChangeSessionGap={handleChangeSessionGap}
      onExportCleanedZip={handleExportCleanedZip}
      onQuickReupload={handleFilesSelected}
      onUploadNew={handleUploadNew}
      onClearData={handleClearData}
    />
  );
}
