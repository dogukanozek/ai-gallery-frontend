import { useEffect, useState } from "react";
import { resolveMediaUrl } from "../api/photos";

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

export function Lightbox({
  photo,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onToggleFavorite,
}) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [copiedOcr, setCopiedOcr] = useState(false);

  useEffect(() => {
    setIsZoomed(false);
    setCopiedOcr(false);
  }, [photo?.id]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && hasPrev) onPrev();
      if (event.key === "ArrowRight" && hasNext) onNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  if (!photo) return null;

  const imageSrc = isZoomed
    ? resolveMediaUrl(photo.original_url)
    : resolveMediaUrl(photo.thumb_1080_url);

  const exif = photo.exif_data || {};

  return (
    <div className="lightbox-overlay" role="dialog" aria-modal="true">
      <div className="lightbox-toolbar">
        <div className="lightbox-filename" title={photo.original_filename}>
          {photo.original_filename}
        </div>

        <div className="lightbox-actions">
          <button
            type="button"
            className={`secondary-btn ${photo.is_favorite ? "btn-active" : ""}`}
            onClick={() => onToggleFavorite(photo)}
          >
            {photo.is_favorite ? "★ Favorited" : "☆ Favorite"}
          </button>
          <button
            type="button"
            className={`secondary-btn ${isZoomed ? "btn-active" : ""}`}
            onClick={() => setIsZoomed((prev) => !prev)}
          >
            {isZoomed ? "Fit (1080p)" : "Zoom (Original)"}
          </button>
          <a
            href={resolveMediaUrl(photo.download_url)}
            download={photo.original_filename}
            className="secondary-btn lightbox-link-btn"
          >
            Download
          </a>
          <button
            type="button"
            className={`secondary-btn ${showInfo ? "btn-active" : ""}`}
            onClick={() => setShowInfo((prev) => !prev)}
          >
            Info
          </button>
          <button type="button" className="secondary-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>
      </div>

      <div className="lightbox-body">
        <div className="lightbox-stage">
          {hasPrev && (
            <button
              type="button"
              className="lightbox-nav lightbox-nav-prev"
              onClick={onPrev}
              aria-label="Previous photo"
            >
              ‹
            </button>
          )}

          <div
            className={`lightbox-img-wrap ${
              isZoomed ? "lightbox-img-zoomed" : ""
            }`}
            onClick={() => setIsZoomed((prev) => !prev)}
          >
            <img
              src={imageSrc}
              alt={photo.original_filename}
              className="lightbox-img"
            />
          </div>

          {hasNext && (
            <button
              type="button"
              className="lightbox-nav lightbox-nav-next"
              onClick={onNext}
              aria-label="Next photo"
            >
              ›
            </button>
          )}
        </div>

        {showInfo && (
          <aside className="exif-drawer" aria-label="Photo EXIF details">
            <h3>Details</h3>
            <dl className="exif-list">
              <div className="exif-row">
                <dt>Filename</dt>
                <dd>{photo.original_filename}</dd>
              </div>
              <div className="exif-row">
                <dt>Source Path</dt>
                <dd>{photo.relative_source_path || "—"}</dd>
              </div>
              <div className="exif-row">
                <dt>Dimensions</dt>
                <dd>
                  {photo.width && photo.height
                    ? `${photo.width} × ${photo.height}`
                    : "Pending"}
                </dd>
              </div>
              <div className="exif-row">
                <dt>File Size</dt>
                <dd>{formatBytes(photo.file_size)}</dd>
              </div>
              <div className="exif-row">
                <dt>Date</dt>
                <dd>
                  {photo.display_date
                    ? new Date(photo.display_date).toLocaleString()
                    : "—"}
                </dd>
              </div>
              <div className="exif-row">
                <dt>AI Status</dt>
                <dd>{photo.ai_status || "PENDING"}</dd>
              </div>
              {photo.ai_error && (
                <div className="exif-row">
                  <dt>AI Error</dt>
                  <dd className="text-error">{photo.ai_error}</dd>
                </div>
              )}
              {exif.Make && (
                <div className="exif-row">
                  <dt>Camera Make</dt>
                  <dd>{String(exif.Make)}</dd>
                </div>
              )}
              {exif.Model && (
                <div className="exif-row">
                  <dt>Camera Model</dt>
                  <dd>{String(exif.Model)}</dd>
                </div>
              )}
              {exif.FNumber && (
                <div className="exif-row">
                  <dt>Aperture</dt>
                  <dd>f/{exif.FNumber}</dd>
                </div>
              )}
              {exif.ISOSpeedRatings && (
                <div className="exif-row">
                  <dt>ISO</dt>
                  <dd>{String(exif.ISOSpeedRatings)}</dd>
                </div>
              )}
              {exif.FocalLength && (
                <div className="exif-row">
                  <dt>Focal Length</dt>
                  <dd>{exif.FocalLength} mm</dd>
                </div>
              )}
            </dl>

            {photo.has_text && photo.ocr_text && (
              <div className="ocr-section">
                <div className="ocr-section-header">
                  <h4>Extracted Text (OCR)</h4>
                  <button
                    type="button"
                    className="secondary-btn ocr-copy-btn"
                    onClick={async () => {
                      await navigator.clipboard.writeText(photo.ocr_text);
                      setCopiedOcr(true);
                      setTimeout(() => setCopiedOcr(false), 2000);
                    }}
                  >
                    {copiedOcr ? "Copied!" : "Copy Text"}
                  </button>
                </div>
                <pre className="ocr-text-box">{photo.ocr_text}</pre>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
