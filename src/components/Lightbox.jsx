import { useEffect, useRef, useState } from "react";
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

function cleanOcrTextForDisplay(rawText) {
  if (!rawText) return "";
  return String(rawText)
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0 && /[\p{L}\p{N}]/u.test(line))
    .join("\n");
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
  const [ocrExpanded, setOcrExpanded] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    setIsZoomed(false);
    setCopiedOcr(false);
    setOcrExpanded(false);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [photo?.id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "ArrowLeft" && hasPrev) {
        event.preventDefault();
        onPrev();
      }
      if (event.key === "ArrowRight" && hasNext) {
        event.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  if (!photo) return null;

  const imageSrc = isZoomed
    ? resolveMediaUrl(photo.original_url || photo.thumb_1080_url || photo.thumb_300_url)
    : resolveMediaUrl(photo.thumb_1080_url || photo.thumb_300_url || photo.original_url);
  const downloadHref = resolveMediaUrl(photo.download_url);

  const exif = photo.exif_data || {};

  return (
    <div className="lightbox-overlay" role="dialog" aria-modal="true">
      <div className="lightbox-toolbar">
        <div className="lightbox-left">
          <button
            type="button"
            className="lightbox-icon-btn"
            onClick={onClose}
            title="Back to gallery (Esc)"
            aria-label="Close viewer"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="lightbox-filename" title={photo.original_filename}>
            {photo.original_filename}
          </div>
        </div>

        <div className="lightbox-actions">
          <button
            type="button"
            className={`lightbox-icon-btn ${
              isZoomed ? "lightbox-icon-btn-active" : ""
            }`}
            onClick={() => setIsZoomed((prev) => !prev)}
            title={isZoomed ? "Fit to screen" : "Zoom to original"}
            aria-label={isZoomed ? "Fit to screen" : "Zoom to original"}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
              {isZoomed ? (
                <path d="M8 11h6" />
              ) : (
                <path d="M11 8v6M8 11h6" />
              )}
            </svg>
          </button>

          <button
            type="button"
            className={`lightbox-icon-btn ${
              photo.is_favorite ? "lightbox-icon-btn-active" : ""
            }`}
            onClick={() => onToggleFavorite(photo)}
            title={photo.is_favorite ? "Remove from favorites" : "Favorite"}
            aria-label={photo.is_favorite ? "Remove from favorites" : "Favorite"}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill={photo.is_favorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>

          {downloadHref && (
            <a
              href={downloadHref}
              download={photo.original_filename}
              rel="noopener noreferrer"
              className="lightbox-icon-btn"
              title="Download original"
              aria-label="Download original"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </a>
          )}

          <button
            type="button"
            className={`lightbox-icon-btn ${
              showInfo ? "lightbox-icon-btn-active" : ""
            }`}
            onClick={() => setShowInfo((prev) => !prev)}
            title="Info"
            aria-label="Photo info"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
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
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          <div
            className={`lightbox-img-wrap ${
              isZoomed ? "lightbox-img-zoomed" : ""
            }`}
            onClick={() => setIsZoomed((prev) => !prev)}
          >
            {imageSrc && (
              <img
                src={imageSrc}
                alt={photo.original_filename}
                className="lightbox-img"
              />
            )}
          </div>

          {hasNext && (
            <button
              type="button"
              className="lightbox-nav lightbox-nav-next"
              onClick={onNext}
              aria-label="Next photo"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}
        </div>

        {showInfo && (
          <aside className="exif-drawer" aria-label="Photo EXIF details">
            <div className="exif-drawer-header">
              <h3>Info</h3>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowInfo(false)}
                aria-label="Close info panel"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <dl className="exif-list">
              <div className="exif-row">
                <dt>Filename</dt>
                <dd>{photo.original_filename}</dd>
              </div>
              <div className="exif-row">
                <dt>Folder</dt>
                <dd>{photo.relative_source_path || "—"}</dd>
              </div>
              <div className="exif-row">
                <dt>Dimensions</dt>
                <dd>
                  {photo.width && photo.height
                    ? `${photo.width} × ${photo.height}`
                    : "Processing..."}
                </dd>
              </div>
              <div className="exif-row">
                <dt>File Size</dt>
                <dd>{formatBytes(photo.file_size)}</dd>
              </div>
              <div className="exif-row">
                <dt>Taken</dt>
                <dd>
                  {photo.display_date
                    ? new Date(photo.display_date).toLocaleString()
                    : "—"}
                </dd>
              </div>
              {photo.ai_status === "FAILED" && photo.ai_error && (
                <div className="exif-row">
                  <dt>Analysis Notice</dt>
                  <dd className="text-error">{photo.ai_error}</dd>
                </div>
              )}
              <div className="exif-row">
                <dt>AI Description</dt>
                <dd>{photo.ai_caption || "Not generated yet (runs on deep search)"}</dd>
              </div>
              {photo.vlm_answer && (
                <div className="exif-row">
                  <dt>VLM Verify</dt>
                  <dd>{photo.vlm_answer}</dd>
                </div>
              )}
              {photo.similarity != null && (
                <div className="exif-row">
                  <dt>Match Score</dt>
                  <dd>{(photo.similarity * 100).toFixed(1)}%</dd>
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

            {photo.has_text && photo.ocr_text && (() => {
              const formattedOcr = cleanOcrTextForDisplay(photo.ocr_text);
              const ocrLines = formattedOcr ? formattedOcr.split("\n") : [];
              const wordCount = formattedOcr
                ? formattedOcr.split(/\s+/).filter(Boolean).length
                : 0;
              const isLongOcr = ocrLines.length > 6 || formattedOcr.length > 280;
              const visibleOcr =
                isLongOcr && !ocrExpanded
                  ? `${ocrLines.slice(0, 6).join("\n").slice(0, 280)}${
                      formattedOcr.length > 280 && ocrLines.length <= 6 ? "…" : ""
                    }`
                  : formattedOcr;

              if (!formattedOcr) return null;

              return (
                <div className="ocr-section">
                  <div className="ocr-section-header">
                    <div>
                      <h4>Extracted Text (OCR)</h4>
                      <span className="ocr-meta">
                        {ocrLines.length} line{ocrLines.length === 1 ? "" : "s"} ·{" "}
                        {wordCount} word{wordCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="secondary-btn ocr-copy-btn"
                      onClick={async () => {
                        let copied = false;
                        try {
                          if (navigator.clipboard?.writeText) {
                            await navigator.clipboard.writeText(formattedOcr);
                            copied = true;
                          }
                        } catch {
                          copied = false;
                        }
                        if (!copied) {
                          try {
                            const ta = document.createElement("textarea");
                            ta.value = formattedOcr;
                            ta.style.position = "fixed";
                            ta.style.opacity = "0";
                            document.body.appendChild(ta);
                            ta.select();
                            copied = document.execCommand("copy");
                            document.body.removeChild(ta);
                          } catch {
                            copied = false;
                          }
                        }
                        if (copied) {
                          setCopiedOcr(true);
                          if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                          copyTimerRef.current = setTimeout(() => {
                            setCopiedOcr(false);
                            copyTimerRef.current = null;
                          }, 2000);
                        }
                      }}
                    >
                      {copiedOcr ? "Copied!" : "Copy Text"}
                    </button>
                  </div>
                  <div
                    className={`ocr-text-box ${
                      isLongOcr && !ocrExpanded ? "ocr-text-box-collapsed" : ""
                    }`}
                  >
                    {visibleOcr}
                  </div>
                  {isLongOcr && (
                    <button
                      type="button"
                      className="ocr-toggle-btn"
                      onClick={() => setOcrExpanded((prev) => !prev)}
                    >
                      {ocrExpanded ? "Show less" : `Show all (${ocrLines.length} lines)`}
                    </button>
                  )}
                </div>
              );
            })()}
          </aside>
        )}
      </div>
    </div>
  );
}
