import { useRef, useState } from "react";
import { runImportQueue } from "../api/upload";
import { DropZone } from "../components/DropZone";
import { UploadProgress } from "../components/UploadProgress";

export function ImportPage() {
  const [progress, setProgress] = useState(null);
  const [notice, setNotice] = useState("");
  const abortControllerRef = useRef(null);

  const isRunning =
    progress?.phase === "hashing" ||
    progress?.phase === "deduplicating" ||
    progress?.phase === "uploading";

  const handleFilesSelected = async (items) => {
    setNotice("");
    if (!items || items.length === 0) {
      setNotice("No supported image files were found in your selection.");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await runImportQueue(items, {
        concurrency: 3,
        signal: controller.signal,
        onProgress: (nextState) => setProgress(nextState),
      });
    } catch (err) {
      if (err?.name !== "CanceledError" && !controller.signal.aborted) {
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

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Import from PC</h1>
          <p className="page-subtitle">
            Select photos or entire nested folders. Duplicates are skipped via
            client-side SHA-256 before uploading.
          </p>
        </div>
      </div>

      <DropZone disabled={isRunning} onFilesSelected={handleFilesSelected} />

      {notice && <div className="notice-banner">{notice}</div>}

      <UploadProgress
        progress={progress}
        onCancel={handleCancel}
        onReset={handleReset}
      />
    </section>
  );
}
