import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import { decodeBlurHashToDataUrl } from "../utils/blurhash";

const GAP_PX = 10;
const TARGET_TILE_WIDTH = 190;
const HEADER_HEIGHT = 44;

function PhotoTile({
  photo,
  tileSize,
  isSelected,
  selectionMode,
  onToggleSelect,
  onOpenPhoto,
}) {
  const imgRef = useRef(null);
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
  }, [blurhashDataUrl, photo.thumb_300_url]);

  return (
    <div
      className={`photo-tile ${isSelected ? "photo-tile-selected" : ""}`}
      style={{
        width: `${tileSize}px`,
        height: `${tileSize}px`,
        backgroundImage: blurhashDataUrl ? `url(${blurhashDataUrl})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
      onClick={() => {
        if (selectionMode) {
          onToggleSelect(photo.id);
        } else {
          onOpenPhoto(photo);
        }
      }}
    >
      <img
        ref={imgRef}
        src={resolveMediaUrl(photo.thumb_300_url)}
        alt={photo.original_filename}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`photo-tile-img ${loaded ? "photo-tile-img-loaded" : ""}`}
      />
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
        {isSelected ? "✓" : ""}
      </button>
      {photo.ai_status && photo.ai_status !== "COMPLETED" && (
        <span
          className={`tile-ai-dot tile-ai-${photo.ai_status.toLowerCase()}`}
          title={
            photo.ai_error
              ? `AI ${photo.ai_status}: ${photo.ai_error}`
              : `AI: ${photo.ai_status}`
          }
          aria-label={`AI status: ${photo.ai_status}`}
        />
      )}
      {photo.has_text && (
        <span
          className="tile-text-badge"
          title="Contains detected text (OCR)"
          aria-label="Contains text"
        >
          T
        </span>
      )}
      {photo.is_favorite && (
        <span className="tile-favorite-badge" title="Favorite" aria-label="Favorite">
          ★
        </span>
      )}
    </div>
  );
}

function formatGroupDate(isoString) {
  if (!isoString) return "Unknown Date";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown Date";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getDateKey(isoString) {
  if (!isoString) return "unknown";
  return isoString.slice(0, 10);
}

export function VirtualPhotoGrid({
  photos,
  selectedIds,
  selectionMode,
  onToggleSelect,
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

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const columns = useMemo(() => {
    return Math.max(
      2,
      Math.floor((containerWidth + GAP_PX) / (TARGET_TILE_WIDTH + GAP_PX))
    );
  }, [containerWidth]);

  const tileSize = useMemo(() => {
    return Math.max(
      120,
      Math.floor((containerWidth - GAP_PX * (columns - 1)) / columns)
    );
  }, [containerWidth, columns]);

  const rows = useMemo(() => {
    const grouped = new Map();
    for (const photo of photos) {
      const key = getDateKey(photo.display_date);
      if (!grouped.has(key)) {
        grouped.set(key, {
          label: formatGroupDate(photo.display_date),
          items: [],
        });
      }
      grouped.get(key).items.push(photo);
    }

    const flatRows = [];
    for (const [dateKey, group] of grouped.entries()) {
      flatRows.push({
        type: "header",
        key: `header-${dateKey}`,
        label: group.label,
        count: group.items.length,
      });

      for (let i = 0; i < group.items.length; i += columns) {
        flatRows.push({
          type: "row",
          key: `row-${dateKey}-${i}`,
          photos: group.items.slice(i, i + columns),
        });
      }
    }
    return flatRows;
  }, [photos, columns]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) =>
      rows[index]?.type === "header" ? HEADER_HEIGHT : tileSize + GAP_PX,
    overscan: 6,
  });

  const virtualItems = virtualizer.getVirtualItems();

  useEffect(() => {
    const last = virtualItems[virtualItems.length - 1];
    if (!last) return;
    if (last.index >= rows.length - 4 && hasNextPage && !isFetchingNextPage) {
      onLoadMore();
    }
  }, [virtualItems, rows.length, hasNextPage, isFetchingNextPage, onLoadMore]);

  return (
    <div ref={scrollRef} className="virtual-grid-scroll">
      <div
        className="virtual-grid-inner"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {virtualItems.map((virtualRow) => {
          const item = rows[virtualRow.index];
          if (!item) return null;

          if (item.type === "header") {
            return (
              <div
                key={item.key}
                className="virtual-date-header"
                style={{
                  transform: `translateY(${virtualRow.start}px)`,
                  height: `${HEADER_HEIGHT}px`,
                }}
              >
                <span className="date-header-title">{item.label}</span>
                <span className="date-header-count">{item.count}</span>
              </div>
            );
          }

          return (
            <div
              key={item.key}
              className="virtual-photo-row"
              style={{
                transform: `translateY(${virtualRow.start}px)`,
                height: `${tileSize + GAP_PX}px`,
                gridTemplateColumns: `repeat(${columns}, ${tileSize}px)`,
                gap: `${GAP_PX}px`,
              }}
            >
              {item.photos.map((photo) => (
                <PhotoTile
                  key={photo.id}
                  photo={photo}
                  tileSize={tileSize}
                  isSelected={selectedIds.has(photo.id)}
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
