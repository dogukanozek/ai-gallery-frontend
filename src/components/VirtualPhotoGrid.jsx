import { useVirtualizer } from "@tanstack/react-virtual";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import { decodeBlurHashToDataUrl } from "../utils/blurhash";

const GAP_PX = 5;
const HEADER_HEIGHT = 50;

function clampAspectRatio(width, height) {
  if (!width || !height || height <= 0) return 1;
  return Math.max(0.45, Math.min(2.5, width / height));
}

function buildJustifiedRow(key, items, rowHeight, containerWidth, fillWidth) {
  const totalGap = GAP_PX * Math.max(0, items.length - 1);
  let effectiveHeight = rowHeight;

  if (!fillWidth && items.length === 1) {
    const rawW = items[0].aspect * rowHeight;
    if (rawW > containerWidth) {
      effectiveHeight = Math.max(100, Math.round(containerWidth / items[0].aspect));
    }
  }

  let usedWidth = 0;
  const cells = items.map((item, idx) => {
    let width;
    if (fillWidth && idx === items.length - 1) {
      width = Math.max(48, containerWidth - totalGap - usedWidth);
    } else {
      width = Math.max(48, Math.round(item.aspect * effectiveHeight));
    }
    usedWidth += width;
    return {
      photo: item.photo,
      width,
      height: effectiveHeight,
    };
  });

  return {
    type: "row",
    key,
    cells,
    rowHeight: effectiveHeight,
    height: effectiveHeight + GAP_PX,
  };
}

function CheckIcon({ size = 13 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const PhotoTile = memo(function PhotoTile({
  photo,
  width,
  height,
  isSelected,
  selectionMode,
  onToggleSelect,
  onOpenPhoto,
}) {
  const imgRef = useRef(null);
  const thumbUrl = resolveMediaUrl(photo.thumb_300_url);
  const blurhashDataUrl = useMemo(
    () => decodeBlurHashToDataUrl(photo.blurhash),
    [photo.blurhash]
  );
  const [loaded, setLoaded] = useState(() => !blurhashDataUrl);

  useEffect(() => {
    if (!blurhashDataUrl) {
      setLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [blurhashDataUrl, thumbUrl]);

  const activateTile = () => {
    if (selectionMode) {
      onToggleSelect(photo.id);
    } else {
      onOpenPhoto(photo);
    }
  };

  return (
    <div
      className={`photo-tile ${isSelected ? "photo-tile-selected" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={photo.original_filename}
      style={{
        width: `${width}px`,
        height: `${height}px`,
      }}
      onClick={activateTile}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activateTile();
        }
      }}
    >
      <div
        className="photo-tile-media"
        style={{
          backgroundImage: blurhashDataUrl ? `url(${blurhashDataUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {thumbUrl && (
          <img
            ref={imgRef}
            src={thumbUrl}
            alt={photo.original_filename}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
            className={`photo-tile-img ${loaded ? "photo-tile-img-loaded" : ""}`}
          />
        )}
        <div className="photo-tile-scrim" aria-hidden="true" />
      </div>

      <button
        type="button"
        aria-label={isSelected ? "Deselect photo" : "Select photo"}
        className={`tile-select-btn ${
          isSelected ? "tile-select-btn-checked" : ""
        }`}
        onClick={(event) => {
          event.stopPropagation();
          onToggleSelect(photo.id);
        }}
      >
        {isSelected && <CheckIcon size={12} />}
      </button>

      {photo.has_text && (
        <span
          className="tile-text-badge"
          title="Contains readable text"
          aria-label="Contains text"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="8" y1="13" x2="16" y2="13" />
          </svg>
        </span>
      )}

      {photo.is_favorite && (
        <span
          className="tile-favorite-badge"
          title="Favorite"
          aria-label="Favorite"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </span>
      )}
    </div>
  );
});

function formatGroupDate(isoString) {
  if (!isoString) return "Unknown Date";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown Date";
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function getDateKey(isoString) {
  if (!isoString) return "unknown";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "unknown";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function VirtualPhotoGrid({
  photos,
  selectedIds,
  selectionMode,
  groupByDate = true,
  onToggleSelect,
  onToggleSelectGroup,
  onOpenPhoto,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}) {
  const scrollRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(960);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;

    let rafId = null;
    const updateWidth = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const width = el.clientWidth - 4;
        if (width > 120) {
          setContainerWidth(width);
        }
      });
    };
    const initial = el.clientWidth - 4;
    if (initial > 120) setContainerWidth(initial);

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const targetRowHeight = useMemo(() => {
    if (containerWidth < 560) return 145;
    if (containerWidth < 900) return 180;
    return 205;
  }, [containerWidth]);

  const rows = useMemo(() => {
    const grouped = new Map();
    if (!groupByDate) {
      grouped.set("results", {
        label: null,
        items: photos.map((photo) => ({
          photo,
          aspect: clampAspectRatio(photo.width, photo.height),
        })),
      });
    } else {
      for (const photo of photos) {
        const key = getDateKey(photo.display_date);
        if (!grouped.has(key)) {
          grouped.set(key, {
            label: formatGroupDate(photo.display_date),
            items: [],
          });
        }
        grouped.get(key).items.push({
          photo,
          aspect: clampAspectRatio(photo.width, photo.height),
        });
      }
    }

    const flatRows = [];
    for (const [dateKey, group] of grouped.entries()) {
      if (group.label) {
        const groupPhotoIds = group.items.map((item) => item.photo.id);
        flatRows.push({
          type: "header",
          key: `header-${dateKey}`,
          label: group.label,
          count: group.items.length,
          photoIds: groupPhotoIds,
          height: HEADER_HEIGHT,
        });
      }

      let currentRow = [];
      let aspectSum = 0;
      let rowIndex = 0;

      for (const item of group.items) {
        const nextAspectSum = aspectSum + item.aspect;
        const projectedWidth =
          nextAspectSum * targetRowHeight + GAP_PX * currentRow.length;

        if (currentRow.length > 0 && projectedWidth > containerWidth) {
          const availableWidth = Math.max(
            120,
            containerWidth - GAP_PX * (currentRow.length - 1)
          );
          const justifiedHeight = Math.min(
            Math.round(targetRowHeight * 1.42),
            Math.max(105, Math.round(availableWidth / aspectSum))
          );
          flatRows.push(
            buildJustifiedRow(
              `row-${dateKey}-${rowIndex++}`,
              currentRow,
              justifiedHeight,
              containerWidth,
              true
            )
          );
          currentRow = [item];
          aspectSum = item.aspect;
        } else {
          currentRow.push(item);
          aspectSum = nextAspectSum;
        }
      }

      if (currentRow.length > 0) {
        const naturalWidth =
          aspectSum * targetRowHeight + GAP_PX * (currentRow.length - 1);
        const almostFull = naturalWidth >= containerWidth * 0.86;
        const rowHeight = almostFull
          ? Math.min(
              Math.round(targetRowHeight * 1.35),
              Math.max(
                105,
                Math.round(
                  (containerWidth - GAP_PX * (currentRow.length - 1)) / aspectSum
                )
              )
            )
          : targetRowHeight;

        flatRows.push(
          buildJustifiedRow(
            `row-${dateKey}-${rowIndex++}`,
            currentRow,
            rowHeight,
            containerWidth,
            almostFull
          )
        );
      }
    }

    return flatRows;
  }, [photos, containerWidth, targetRowHeight, groupByDate]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    getItemKey: (index) => rows[index]?.key ?? index,
    estimateSize: (index) => rows[index]?.height ?? targetRowHeight + GAP_PX,
    overscan: 6,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [virtualizer, rows]);

  const virtualItems = virtualizer.getVirtualItems();

  useEffect(() => {
    const last = virtualItems[virtualItems.length - 1];
    if (!last) return;
    if (last.index >= rows.length - 4 && hasNextPage && !isFetchingNextPage) {
      onLoadMore();
    }
  }, [virtualItems, rows.length, hasNextPage, isFetchingNextPage, onLoadMore]);

  return (
    <div
      ref={scrollRef}
      className={`virtual-grid-scroll ${
        selectionMode ? "selection-mode-active" : ""
      }`}
    >
      <div
        className="virtual-grid-inner"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {virtualItems.map((virtualRow) => {
          const item = rows[virtualRow.index];
          if (!item) return null;

          if (item.type === "header") {
            const allDaySelected =
              item.photoIds.length > 0 &&
              item.photoIds.every((id) => selectedIds.has(id));
            return (
              <div
                key={item.key}
                className="virtual-date-header"
                style={{
                  transform: `translateY(${virtualRow.start}px)`,
                  height: `${HEADER_HEIGHT}px`,
                }}
              >
                {onToggleSelectGroup && (
                  <button
                    type="button"
                    className={`date-select-btn ${
                      allDaySelected ? "date-select-btn-checked" : ""
                    }`}
                    onClick={() => onToggleSelectGroup(item.photoIds)}
                    title={
                      allDaySelected
                        ? `Deselect all from ${item.label}`
                        : `Select all from ${item.label}`
                    }
                    aria-label={
                      allDaySelected
                        ? `Deselect all from ${item.label}`
                        : `Select all from ${item.label}`
                    }
                  >
                    {allDaySelected && <CheckIcon size={11} />}
                  </button>
                )}
                <span className="date-header-title">{item.label}</span>
                <span className="date-header-count">{item.count}</span>
                <span className="date-header-rule" aria-hidden="true" />
              </div>
            );
          }

          return (
            <div
              key={item.key}
              className="virtual-photo-row"
              style={{
                transform: `translateY(${virtualRow.start}px)`,
                height: `${item.height}px`,
                gap: `${GAP_PX}px`,
              }}
            >
              {item.cells.map((cell) => (
                <PhotoTile
                  key={cell.photo.id}
                  photo={cell.photo}
                  width={cell.width}
                  height={cell.height}
                  isSelected={selectedIds.has(cell.photo.id)}
                  selectionMode={selectionMode}
                  onToggleSelect={onToggleSelect}
                  onOpenPhoto={onOpenPhoto}
                />
              ))}
            </div>
          );
        })}
      </div>

      {isFetchingNextPage && (
        <div className="grid-loading-more">Loading more photos...</div>
      )}
    </div>
  );
}
