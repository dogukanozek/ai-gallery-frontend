import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import { AddToAlbumModal } from "../components/AddToAlbumModal";
import { Lightbox } from "../components/Lightbox";
import { SelectionToolbar } from "../components/SelectionToolbar";
import { VirtualPhotoGrid } from "../components/VirtualPhotoGrid";
import {
  useAIStatus,
  useBulkDeletePhotos,
  useBulkFavoritePhotos,
  useInfinitePhotos,
  useReprocessPhotos,
  useTogglePhotoFavorite,
} from "../hooks/usePhotos";

export function GalleryPage({
  searchQuery,
  searchMode = "keyword",
  onToggleSearchMode,
  activeAlbum,
  selectedPersons = [],
  onClearAlbum,
  onRemovePerson,
  onClearPersons,
  onGoPeople,
  onGoSimilar,
  onGoImport,
}) {
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [hasTextOnly, setHasTextOnly] = useState(false);
  const [hasFacesOnly, setHasFacesOnly] = useState(false);
  const [ocrQuery, setOcrQuery] = useState("");
  const [aiStatusFilter, setAiStatusFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const [showAlbumModal, setShowAlbumModal] = useState(false);

  const selectedPersonIds = useMemo(
    () => selectedPersons.map((p) => p.id),
    [selectedPersons]
  );

  const isSemanticActive =
    searchMode === "semantic" && (searchQuery || "").trim().length >= 2;

  const filters = useMemo(
    () => ({
      favorite: favoriteOnly ? true : null,
      search: searchMode === "keyword" ? searchQuery : "",
      semanticQuery: isSemanticActive ? searchQuery : "",
      album: activeAlbum?.id || null,
      aiStatus: aiStatusFilter || null,
      hasText: hasTextOnly ? true : null,
      hasFaces: hasFacesOnly ? true : null,
      ocrQuery,
      persons: selectedPersonIds,
      sort: sortOrder,
    }),
    [
      favoriteOnly,
      searchMode,
      isSemanticActive,
      searchQuery,
      activeAlbum?.id,
      aiStatusFilter,
      hasTextOnly,
      hasFacesOnly,
      ocrQuery,
      selectedPersonIds,
      sortOrder,
    ]
  );

  const queryClient = useQueryClient();
  const photosQuery = useInfinitePhotos(filters);
  const aiStatusQuery = useAIStatus();
  const toggleFavorite = useTogglePhotoFavorite();
  const bulkFavorite = useBulkFavoritePhotos();
  const bulkDelete = useBulkDeletePhotos();
  const reprocessPhotos = useReprocessPhotos();

  const aiStats = aiStatusQuery.data;
  const activeBackgroundCount =
    (aiStats?.pending || 0) +
    (aiStats?.processing || 0) +
    (aiStats?.media_pending || 0);
  const prevActiveCountRef = useRef(0);

  useEffect(() => {
    if (prevActiveCountRef.current > 0 && activeBackgroundCount === 0) {
      queryClient.invalidateQueries({ queryKey: ["photos"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
    }
    prevActiveCountRef.current = activeBackgroundCount;
  }, [activeBackgroundCount, queryClient]);

  const photos = useMemo(
    () => photosQuery.data?.pages?.flatMap((page) => page.results || []) || [],
    [photosQuery.data]
  );

  const activeQuery = photosQuery;

  useEffect(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
    setActivePhotoIndex(null);
  }, [activeAlbum?.id]);

  const handleToggleSelect = (photoId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      if (next.size > 0) setSelectionMode(true);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(photos.map((p) => p.id)));
    setSelectionMode(true);
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleBulkFavorite = async (isFavorite) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    await bulkFavorite.mutateAsync({ photoIds: ids, isFavorite });
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} selected photo(s) permanently?`)) {
      return;
    }
    await bulkDelete.mutateAsync(ids);
    handleClearSelection();
  };

  const handleOpenPhoto = (photo) => {
    const index = photos.findIndex((p) => p.id === photo.id);
    if (index !== -1) {
      setActivePhotoIndex(index);
    }
  };

  const activePhoto =
    activePhotoIndex !== null ? photos[activePhotoIndex] || null : null;

  const isBusy = bulkFavorite.isPending || bulkDelete.isPending;

  return (
    <section className="gallery-page">
      <div className="gallery-header">
        <div className="gallery-title-group">
          <h1 className="page-title">
            {activeAlbum ? activeAlbum.title : "Photos"}
          </h1>
          {activeAlbum && (
            <button
              type="button"
              className="secondary-btn"
              onClick={onClearAlbum}
            >
              ← All Photos
            </button>
          )}
        </div>

        <div className="gallery-controls">
          <button
            type="button"
            className={`secondary-btn ${favoriteOnly ? "btn-active" : ""}`}
            onClick={() => setFavoriteOnly((prev) => !prev)}
          >
            {favoriteOnly ? "★ Favorites" : "☆ Favorites"}
          </button>

          <select
            className="select-input"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort order"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="button"
            className={`secondary-btn ${selectionMode ? "btn-active" : ""}`}
            onClick={() => {
              if (selectionMode) {
                handleClearSelection();
              } else {
                setSelectionMode(true);
              }
            }}
          >
            {selectionMode ? "Done Selecting" : "Select"}
          </button>
        </div>
      </div>

      <div className="ai-filter-bar" aria-label="AI filters">
        <span className="ai-filter-label">AI Pipeline:</span>
        <select
          className="select-input"
          value={aiStatusFilter}
          onChange={(e) => setAiStatusFilter(e.target.value)}
          aria-label="Filter by AI status"
        >
          <option value="">All AI Statuses</option>
          <option value="COMPLETED">AI Completed</option>
          <option value="PROCESSING">AI Processing</option>
          <option value="PENDING">AI Pending</option>
          <option value="FAILED">AI Failed</option>
        </select>

        <button
          type="button"
          className="secondary-btn"
          disabled={reprocessPhotos.isPending}
          onClick={() => reprocessPhotos.mutate({})}
          title="Re-queue pending or failed photos for AI processing"
        >
          {reprocessPhotos.isPending ? "Queueing..." : "Reprocess Pending/Failed"}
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
          title="Re-queue all photos in the library for AI processing"
        >
          Reprocess All
        </button>

        <button
          type="button"
          className={`secondary-btn ${hasTextOnly ? "btn-active" : ""}`}
          onClick={() => setHasTextOnly((prev) => !prev)}
        >
          {hasTextOnly ? "T Has Text Only" : "Has Text"}
        </button>

        <button
          type="button"
          className={`secondary-btn ${hasFacesOnly ? "btn-active" : ""}`}
          onClick={() => setHasFacesOnly((prev) => !prev)}
        >
          {hasFacesOnly ? "☺ Has Faces Only" : "Has Faces"}
        </button>

        <input
          type="search"
          className="text-input ocr-search-input"
          placeholder="Search inside OCR text..."
          value={ocrQuery}
          onChange={(e) => setOcrQuery(e.target.value)}
          aria-label="Search OCR text"
        />

        <button
          type="button"
          className={`secondary-btn ${
            selectedPersons.length > 0 ? "btn-active" : ""
          }`}
          onClick={onGoPeople}
        >
          {selectedPersons.length > 0
            ? `People Together (${selectedPersons.length})`
            : "Filter by People"}
        </button>

        {selectedPersons.map((person) => (
          <span key={person.id} className="person-filter-chip">
            {person.cover_face_url && (
              <img
                src={resolveMediaUrl(person.cover_face_url)}
                alt={person.name || "Person"}
                className="person-chip-avatar"
              />
            )}
            <span>{person.name || "Unknown"}</span>
            <button
              type="button"
              className="person-chip-remove"
              aria-label={`Remove ${person.name || "person"} filter`}
              onClick={() => onRemovePerson(person.id)}
            >
              ×
            </button>
          </span>
        ))}

        {selectedPersons.length > 0 && (
          <button
            type="button"
            className="secondary-btn"
            onClick={onClearPersons}
          >
            Clear People
          </button>
        )}
        <button
          type="button"
          className={`secondary-btn ${
            searchMode === "semantic" ? "btn-active" : ""
          }`}
          onClick={onToggleSearchMode}
        >
          {searchMode === "semantic" ? "Semantic AI: ON" : "Semantic AI"}
        </button>

        <button
          type="button"
          className="secondary-btn"
          onClick={onGoSimilar}
        >
          Clean Similar Frames
        </button>

        {activeBackgroundCount > 0 && (
          <span className="ai-live-badge" title="Processing asynchronously in background workers">
            Processing {aiStats?.completed || 0}/{aiStats?.total || 0} ({activeBackgroundCount} queued)
          </span>
        )}
      </div>

      <SelectionToolbar
        selectedCount={selectedIds.size}
        onSelectAll={handleSelectAll}
        onClear={handleClearSelection}
        onFavorite={() => handleBulkFavorite(true)}
        onUnfavorite={() => handleBulkFavorite(false)}
        onAddToAlbum={() => setShowAlbumModal(true)}
        onDelete={handleBulkDelete}
        isBusy={isBusy}
      />

      {activeQuery.isLoading && (
        <div className="empty-state-card">Loading photos...</div>
      )}

      {activeQuery.isError && (
        <div className="empty-state-card text-error">
          Failed to load photos: {activeQuery.error?.message || "Unknown error"}
        </div>
      )}

      {!activeQuery.isLoading && !activeQuery.isError && photos.length === 0 && (
        <div className="empty-state-card">
          <h2>No Photos Found</h2>
          <p>
            {searchQuery || favoriteOnly || activeAlbum
              ? "Try clearing your active search or filters."
              : "Import photos or folders from your computer to get started."}
          </p>
          {!activeAlbum && !searchQuery && !favoriteOnly && (
            <button
              type="button"
              className="primary-btn"
              onClick={onGoImport}
            >
              Import from PC
            </button>
          )}
        </div>
      )}

      {photos.length > 0 && (
        <VirtualPhotoGrid
          photos={photos}
          selectedIds={selectedIds}
          selectionMode={selectionMode}
          onToggleSelect={handleToggleSelect}
          onOpenPhoto={handleOpenPhoto}
          hasNextPage={Boolean(photosQuery.hasNextPage)}
          isFetchingNextPage={photosQuery.isFetchingNextPage}
          onLoadMore={() => photosQuery.fetchNextPage()}
        />
      )}

      {activePhoto && (
        <Lightbox
          photo={activePhoto}
          hasPrev={activePhotoIndex > 0}
          hasNext={activePhotoIndex < photos.length - 1}
          onPrev={() => setActivePhotoIndex((i) => Math.max(0, i - 1))}
          onNext={() =>
            setActivePhotoIndex((i) => Math.min(photos.length - 1, i + 1))
          }
          onClose={() => setActivePhotoIndex(null)}
          onToggleFavorite={(photo) =>
            toggleFavorite.mutate({
              photoId: photo.id,
              isFavorite: !photo.is_favorite,
            })
          }
        />
      )}

      {showAlbumModal && (
        <AddToAlbumModal
          photoIds={Array.from(selectedIds)}
          onClose={() => {
            setShowAlbumModal(false);
            handleClearSelection();
          }}
        />
      )}
    </section>
  );
}
