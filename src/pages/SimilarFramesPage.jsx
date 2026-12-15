import { useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import { useBulkDeletePhotos, useSimilarFrames } from "../hooks/usePhotos";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function SimilarFramesPage() {
  const [threshold, setThreshold] = useState(0.9);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const similarQuery = useSimilarFrames(threshold);
  const bulkDelete = useBulkDeletePhotos();

  const groups = similarQuery.data?.groups || [];

  const toggleSelect = (photoId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleSelectDuplicatesInGroup = (group) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      group.photos.slice(1).forEach((photo) => next.add(photo.id));
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (
      !window.confirm(
        `Delete ${ids.length} selected duplicate photo(s) permanently?`
      )
    ) {
      return;
    }
    await bulkDelete.mutateAsync(ids);
    setSelectedIds(new Set());
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clean Similar Frames</h1>
          <p className="page-subtitle">
            Consecutive shots with high visual similarity are grouped together
            for side-by-side comparison and cleanup.
          </p>
        </div>

        <div className="similar-controls">
          <label className="threshold-label">
            Similarity: <strong>{Math.round(threshold * 100)}%</strong>
            <input
              type="range"
              min="0.80"
              max="0.98"
              step="0.01"
              value={threshold}
              onChange={(e) => {
                setThreshold(Number(e.target.value));
                setSelectedIds(new Set());
              }}
            />
          </label>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => similarQuery.refetch()}
          >
            Refresh
          </button>
          {selectedIds.size > 0 && (
            <button
              type="button"
              className="danger-btn"
              disabled={bulkDelete.isPending}
              onClick={handleDeleteSelected}
            >
              Delete Selected ({selectedIds.size})
            </button>
          )}
        </div>
      </div>

      {similarQuery.isLoading && (
        <div className="empty-state-card">Analyzing consecutive frames...</div>
      )}

      {!similarQuery.isLoading && groups.length === 0 && (
        <div className="empty-state-card">
          <h2>No Similar Frame Groups Found</h2>
          <p>
            No consecutive photos exceeded {Math.round(threshold * 100)}%
            similarity. Try lowering the threshold slider above or ensure photos
            have finished AI embedding processing.
          </p>
        </div>
      )}

      <div className="similar-groups-list">
        {groups.map((group) => (
          <div key={group.group_id} className="similar-group-card">
            <div className="similar-group-header">
              <div>
                <strong>{group.photos.length} similar shots</strong>
                <span className="similar-score">
                  Avg similarity: {Math.round(group.avg_similarity * 100)}%
                </span>
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => handleSelectDuplicatesInGroup(group)}
              >
                Select All Except First
              </button>
            </div>

            <div className="similar-frames-row">
              {group.photos.map((photo, index) => {
                const isSelected = selectedIds.has(photo.id);
                return (
                  <div
                    key={photo.id}
                    className={`similar-frame-item ${
                      isSelected ? "similar-frame-selected" : ""
                    }`}
                    onClick={() => toggleSelect(photo.id)}
                  >
                    <img
                      src={resolveMediaUrl(photo.thumb_300_url)}
                      alt={photo.original_filename}
                      className="similar-frame-img"
                    />
                    <div className="similar-frame-meta">
                      <div className="similar-frame-name" title={photo.original_filename}>
                        {index === 0 ? "★ " : ""}
                        {photo.original_filename}
                      </div>
                      <div className="similar-frame-sub">
                        {photo.width && photo.height
                          ? `${photo.width}×${photo.height}`
                          : "—"} {" · "}
                        {formatBytes(photo.file_size)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
