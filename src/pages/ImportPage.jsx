import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { runImportQueue } from "../api/upload";
import { DropZone } from "../components/DropZone";
import { UploadProgress } from "../components/UploadProgress";
import { useReprocessPhotos } from "../hooks/usePhotos";

export function ImportPage({
  healthQuery,
  aiStatusQuery,
  libraryStatusQuery,
  triggerLibraryScan,
}) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(null);
  const [notice, setNotice] = useState("");
  const abortControllerRef = useRef(null);
  const reprocessPhotos = useReprocessPhotos();

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scanState = libraryStatusQuery?.data;
  const aiStats = aiStatusQuery?.data;
  const healthData = healthQuery?.data;
  const isScanning =
    triggerLibraryScan?.isPending ||
    scanState?.status === "scanning" ||
    scanState?.status === "queued";

  const isRunning =
    progress?.phase === "hashing" ||
    progress?.phase === "deduplicating" ||
    progress?.phase === "uploading";

  const handleFilesSelected = async (items) => {
    if (abortControllerRef.current) return;
    setNotice("");
    if (!items || items.length === 0) {
      setNotice("No supported image files were found in your selection.");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const finalState = await runImportQueue(items, {
        signal: controller.signal,
        onProgress: (nextState) => setProgress(nextState),
      });
      if (finalState?.uploaded > 0) {
        queryClient.invalidateQueries({ queryKey: ["photos"] });
        queryClient.invalidateQueries({ queryKey: ["gallery", "ai-status"] });
        queryClient.invalidateQueries({ queryKey: ["gallery", "filter-options"] });
      }
    } catch (err) {
      if (!err?.isCanceled && err?.name !== "CanceledError" && !controller.signal.aborted) {
        setNotice(err?.message || "Import failed unexpectedly.");
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
  };

  const handleReset = () => {
    setProgress(null);
    setNotice("");
  };

  const discoveredRoots = scanState?.discovered_roots || [];

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Library & Sync</h1>
          <p className="page-subtitle">
            Your standard computer photo folders are indexed automatically
            without duplicating originals.
          </p>
        </div>
      </div>

      <div className="library-sections-stack">
        <div className="surface-card">
          <div className="surface-card-header">
            <div>
              <h2 className="surface-card-title">Automatic Folder Sync</h2>
              <p className="surface-card-desc">
                {isScanning
                  ? "Scanning your folders for new or moved photos..."
                  : scanState?.finished_at
                  ? `Last synced: ${new Date(scanState.finished_at).toLocaleString()}`
                  : "Automatically watches standard photo directories on your computer."}
              </p>
            </div>
            <button
              type="button"
              className="primary-btn"
              disabled={isScanning}
              onClick={() => triggerLibraryScan?.mutate()}
            >
              {isScanning ? "Scanning..." : "Scan Folders Now"}
            </button>
          </div>

          {triggerLibraryScan?.isError && (
            <div className="notice-banner">
              {triggerLibraryScan.error?.message || "Failed to start folder scan."}
            </div>
          )}

          <div className="roots-chip-list">
            {discoveredRoots.length > 0 ? (
              discoveredRoots.map((root) => (
                <span key={root.path} className="root-folder-pill">
                  <span>{root.label}</span>
                </span>
              ))
            ) : (
              <span className="page-subtitle">
                No standard host photo directories detected yet.
              </span>
            )}
          </div>

          <div className="counters-grid">
            <div className="counter-box">
              <span className="counter-value">
                {(scanState?.files_seen || 0).toLocaleString()}
              </span>
              <span className="counter-label">Files Checked</span>
            </div>
            <div className="counter-box">
              <span className="counter-value counter-uploaded">
                {(scanState?.added || 0).toLocaleString()}
              </span>
              <span className="counter-label">Newly Added</span>
            </div>
            <div className="counter-box">
              <span className="counter-value counter-skipped">
                {(scanState?.skipped || 0).toLocaleString()}
              </span>
              <span className="counter-label">Already Indexed</span>
            </div>
            <div className="counter-box">
              <span className="counter-value">
                {(aiStats?.total || 0).toLocaleString()}
              </span>
              <span className="counter-label">Total in Gallery</span>
            </div>
          </div>
        </div>

        <div className="surface-card">
          <div className="surface-card-header">
            <div>
              <h2 className="surface-card-title">Add Extra Photos or Folders</h2>
              <p className="surface-card-desc">
                Drop photos from external drives or custom folders to add them to
                your library.
              </p>
            </div>
          </div>

          <DropZone
            disabled={isRunning}
            onFilesSelected={handleFilesSelected}
            onError={(msg) => setNotice(msg)}
          />

          {notice && <div className="notice-banner">{notice}</div>}

          <UploadProgress
            progress={progress}
            onCancel={handleCancel}
            onReset={handleReset}
          />
        </div>

        <details className="dev-diagnostics">
          <summary className="dev-diagnostics-summary">
            <span>Developer & System Diagnostics</span>
            <span>▾</span>
          </summary>

          <div className="dev-diagnostics-body">
            <div className="dev-grid">
              <div className="dev-kv-box">
                <span>Mode</span>
                <strong>{healthData?.mode || "local"}</strong>
              </div>
              <div className="dev-kv-box">
                <span>PostgreSQL</span>
                <strong>{healthData?.services?.database || "unknown"}</strong>
              </div>
              <div className="dev-kv-box">
                <span>pgvector</span>
                <strong>{healthData?.services?.pgvector || "unknown"}</strong>
              </div>
              <div className="dev-kv-box">
                <span>Redis</span>
                <strong>{healthData?.services?.redis || "unknown"}</strong>
              </div>
              <div className="dev-kv-box">
                <span>Media Queue</span>
                <strong>{aiStats?.media_pending ?? 0}</strong>
              </div>
              <div className="dev-kv-box">
                <span>Media Failed</span>
                <strong>{aiStats?.media_failed ?? 0}</strong>
              </div>
              <div className="dev-kv-box">
                <span>AI Pending / Processing</span>
                <strong>
                  {(aiStats?.pending ?? 0) + (aiStats?.processing ?? 0)}
                </strong>
              </div>
              <div className="dev-kv-box">
                <span>AI Completed</span>
                <strong>{aiStats?.completed ?? 0}</strong>
              </div>
              <div className="dev-kv-box">
                <span>AI Failed</span>
                <strong>{aiStats?.failed ?? 0}</strong>
              </div>
              <div className="dev-kv-box">
                <span>Semantic Missing</span>
                <strong>{aiStats?.semantic_missing ?? 0}</strong>
              </div>
            </div>

            {reprocessPhotos.isError && (
              <div className="notice-banner">
                {reprocessPhotos.error?.message || "Failed to queue reprocessing."}
              </div>
            )}

            <div className="dev-actions-row">
              <button
                type="button"
                className="secondary-btn"
                disabled={reprocessPhotos.isPending}
                onClick={() => reprocessPhotos.mutate({})}
              >
                {reprocessPhotos.isPending
                  ? "Queueing..."
                  : "Reprocess Pending / Failed"}
              </button>
              <button
                type="button"
                className="secondary-btn"
                disabled={reprocessPhotos.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      "Re-run AI analysis (OCR, faces, embeddings) for all photos in the library?"
                    )
                  ) {
                    reprocessPhotos.mutate({ all: true });
                  }
                }}
              >
                Reprocess All Photos
              </button>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
