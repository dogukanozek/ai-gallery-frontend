const PHASE_LABELS = {
  hashing: "Computing SHA-256 hashes...",
  deduplicating: "Checking for existing photos on server...",
  uploading: "Uploading new photos in mini-batches...",
  completed: "Import completed",
  cancelled: "Import cancelled",
  failed: "Import failed",
};

export function UploadProgress({ progress, onCancel, onReset }) {
  if (!progress) return null;

  const {
    phase,
    total,
    hashed,
    skipped,
    uploaded,
    failed,
    inProgress,
    logs,
  } = progress;

  const processed = skipped + uploaded + failed;
  const percent =
    total > 0
      ? phase === "hashing"
        ? Math.round((hashed / total) * 30)
        : Math.min(100, 30 + Math.round((processed / total) * 70))
      : 0;

  const isRunning =
    phase === "hashing" || phase === "deduplicating" || phase === "uploading";

  return (
    <div className="upload-progress-card">
      <div className="upload-progress-header">
        <div>
          <h2 className="upload-progress-title">
            {PHASE_LABELS[phase] || "Processing..."}
          </h2>
          <p className="upload-progress-meta">
            {processed} / {total} settled
            {inProgress > 0 ? ` (${inProgress} uploading)` : ""}
          </p>
        </div>

        <div className="upload-progress-actions">
          {isRunning ? (
            <button type="button" className="secondary-btn" onClick={onCancel}>
              Cancel
            </button>
          ) : (
            <button type="button" className="secondary-btn" onClick={onReset}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Import progress"
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>

      <div className="counters-grid">
        <div className="counter-box">
          <span className="counter-value">{total}</span>
          <span className="counter-label">Total Found</span>
        </div>
        <div className="counter-box">
          <span className="counter-value counter-uploaded">{uploaded}</span>
          <span className="counter-label">Uploaded</span>
        </div>
        <div className="counter-box">
          <span className="counter-value counter-skipped">{skipped}</span>
          <span className="counter-label">Skipped (Duplicate)</span>
        </div>
        <div className="counter-box">
          <span className="counter-value counter-failed">{failed}</span>
          <span className="counter-label">Failed</span>
        </div>
      </div>

      {logs?.length > 0 && (
        <div className="upload-log-list">
          <div className="upload-log-header">Recent Activity</div>
          {logs.map((entry) => (
            <div key={entry.id} className="upload-log-row">
              <span className={`log-pill log-pill-${entry.status}`}>
                {entry.status}
              </span>
              <span className="log-filename" title={entry.filename}>
                {entry.filename}
              </span>
              <span className="log-message">{entry.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
