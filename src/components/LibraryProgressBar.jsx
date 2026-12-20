export function LibraryProgressBar({ libraryStatus, aiStats, isSyncing }) {
  const scanState = libraryStatus?.status;
  const isScanning = isSyncing || scanState === "scanning" || scanState === "queued";

  const total = aiStats?.total ?? 0;
  const completed = aiStats?.completed ?? 0;
  const mediaPending = aiStats?.media_pending ?? 0;
  const mediaFailed = aiStats?.media_failed ?? 0;
  const pending = aiStats?.pending ?? 0;
  const processing = aiStats?.processing ?? 0;
  const failed = aiStats?.failed ?? 0;
  const totalFailed = failed + mediaFailed;
  const remaining = Math.max(
    0,
    mediaPending + Math.max(0, pending - mediaFailed) + processing
  );

  const isProcessing = remaining > 0;
  const hasFailures = totalFailed > 0;

  if (!isScanning && !isProcessing && !hasFailures) {
    return null;
  }

  const filesSeen = libraryStatus?.files_seen ?? 0;
  const added = libraryStatus?.added ?? 0;
  const denominator = total > 0 ? total : 0;
  const doneCount = Math.min(denominator, completed + totalFailed);
  const percent =
    denominator > 0
      ? Math.min(100, Math.round((doneCount / denominator) * 100))
      : 0;

  const headline = isScanning
    ? "Scanning folders..."
    : !isProcessing && hasFailures
    ? mediaFailed > 0
      ? "Media processing failed"
      : "Processing finished with errors"
    : mediaPending > 0
    ? "Preparing photos..."
    : "Processing photos...";

  const showIndeterminate = isScanning && denominator === 0;

  return (
    <div
      className="library-progress-banner"
      role="status"
      aria-live="polite"
      aria-label={headline}
    >
      <div className="library-progress-top">
        <div className="library-progress-title">
          <span className="library-progress-dot" aria-hidden="true" />
          <strong>{headline}</strong>
          {!showIndeterminate && (
            <span className="library-progress-percent">{percent}%</span>
          )}
        </div>

        <div className="library-progress-stats">
          <span className="library-progress-stat">
            Found: <strong>{isScanning ? filesSeen : total}</strong>
          </span>
          {isScanning && added > 0 && (
            <span className="library-progress-stat">
              New: <strong>{added}</strong>
            </span>
          )}
          <span className="library-progress-stat">
            Processed: <strong>{completed}</strong>
          </span>
          <span className="library-progress-stat">
            Remaining: <strong>{remaining}</strong>
          </span>
          {mediaFailed > 0 && (
            <span className="library-progress-stat library-progress-stat-error">
              Media failed: <strong>{mediaFailed}</strong>
            </span>
          )}
          {failed > 0 && (
            <span className="library-progress-stat library-progress-stat-error">
              Failed: <strong>{failed}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="library-progress-track">
        <div
          className={`library-progress-fill ${
            showIndeterminate ? "library-progress-fill-indeterminate" : ""
          }`}
          style={showIndeterminate ? undefined : { width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
