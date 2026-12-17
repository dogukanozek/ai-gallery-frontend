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
  useFilterOptions,
  useInfinitePhotos,
  useTogglePhotoFavorite,
} from "../hooks/usePhotos";

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function GalleryPage({
  searchQuery,
  searchMode = "keyword",
  activeAlbum,
  selectedPersons = [],
  onClearAlbum,
  onRemovePerson,
  onClearPersons,
  onGoImport,
  onSyncFolders,
  isSyncing = false,
}) {
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [hasTextOnly, setHasTextOnly] = useState(false);
  const [hasFacesOnly, setHasFacesOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [faceFilterMode, setFaceFilterMode] = useState("any"); // any | exact | min3
  const [exactFaceCount, setExactFaceCount] = useState("");
  const [orientation, setOrientation] = useState("");
  const [folder, setFolder] = useState("");
  const [camera, setCamera] = useState("");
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

  const computedFaceCount =
    faceFilterMode === "exact" && exactFaceCount !== "" ? exactFaceCount : null;
  const computedMinFaces = faceFilterMode === "min3" ? 3 : null;

  const filters = useMemo(
    () => ({
      favorite: favoriteOnly ? true : null,
      search: searchMode === "keyword" ? searchQuery : "",
      semanticQuery: isSemanticActive ? searchQuery : "",
      album: activeAlbum?.id || null,
      hasText: hasTextOnly ? true : null,
      hasFaces: hasFacesOnly ? true : null,
      persons: selectedPersonIds,
      dateFrom,
      dateTo,
      faceCount: computedFaceCount,
      minFaces: computedMinFaces,
      orientation,
      folder,
      camera,
      sort: sortOrder,
    }),
    [
      favoriteOnly,
      searchMode,
      isSemanticActive,
      searchQuery,
      activeAlbum?.id,
      hasTextOnly,
      hasFacesOnly,
      selectedPersonIds,
      dateFrom,
      dateTo,
      computedFaceCount,
      computedMinFaces,
      orientation,
      folder,
      camera,
      sortOrder,
    ]
  );

  const queryClient = useQueryClient();
  const photosQuery = useInfinitePhotos(filters);
  const filterOptionsQuery = useFilterOptions();
  const aiStatusQuery = useAIStatus();
  const toggleFavorite = useTogglePhotoFavorite();
  const bulkFavorite = useBulkFavoritePhotos();
  const bulkDelete = useBulkDeletePhotos();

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
      queryClient.invalidateQueries({ queryKey: ["gallery", "filter-options"] });
    }
    prevActiveCountRef.current = activeBackgroundCount;
  }, [activeBackgroundCount, queryClient]);

  const photos = useMemo(
    () => photosQuery.data?.pages?.flatMap((page) => page.results || []) || [],
    [photosQuery.data]
  );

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
    if (!window.confirm(`Remove ${ids.length} selected photo(s) from the gallery?`)) {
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

  const applyDatePreset = (preset) => {
    const now = new Date();
    const todayStr = toIsoDate(now);
    if (preset === "any") {
      setDateFrom("");
      setDateTo("");
      return;
    }
    if (preset === "today") {
      setDateFrom(todayStr);
      setDateTo(todayStr);
      return;
    }
    if (preset === "7d") {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setDateFrom(toIsoDate(start));
      setDateTo(todayStr);
      return;
    }
    if (preset === "30d") {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      setDateFrom(toIsoDate(start));
      setDateTo(todayStr);
      return;
    }
    if (preset === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(toIsoDate(start));
      setDateTo(todayStr);
    }
  };

  const applyYearFilter = (year) => {
    setDateFrom(`${year}-01-01`);
    setDateTo(`${year}-12-31`);
  };

  const resetDetailedFilters = () => {
    setDateFrom("");
    setDateTo("");
    setFaceFilterMode("any");
    setExactFaceCount("");
    setOrientation("");
    setFolder("");
    setCamera("");
  };

  const detailedFilterCount = [
    Boolean(dateFrom || dateTo),
    faceFilterMode !== "any",
    Boolean(orientation),
    Boolean(folder),
    Boolean(camera),
  ].filter(Boolean).length;

  const activePhoto =
    activePhotoIndex !== null ? photos[activePhotoIndex] || null : null;

  const isBusy = bulkFavorite.isPending || bulkDelete.isPending;
  const hasActiveFilters = Boolean(
    searchQuery ||
      favoriteOnly ||
      hasTextOnly ||
      hasFacesOnly ||
      selectedPersons.length > 0 ||
      activeAlbum ||
      detailedFilterCount > 0
  );

  const isDefaultFilter = !favoriteOnly && !hasTextOnly && !hasFacesOnly;
  const filterOptions = filterOptionsQuery.data || {};
  const availableYears = filterOptions.years || [];
  const availableFolders = filterOptions.folders || [];
  const availableCameras = filterOptions.cameras || [];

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
          <div className="filter-pills-group" role="group" aria-label="Quick filters">
            <button
              type="button"
              className={`filter-pill ${isDefaultFilter ? "filter-pill-active" : ""}`}
              onClick={() => {
                setFavoriteOnly(false);
                setHasTextOnly(false);
                setHasFacesOnly(false);
              }}
            >
              All
            </button>
            <button
              type="button"
              className={`filter-pill ${favoriteOnly ? "filter-pill-active" : ""}`}
              onClick={() => setFavoriteOnly((prev) => !prev)}
            >
              ★ Favorites
            </button>
            <button
              type="button"
              className={`filter-pill ${hasTextOnly ? "filter-pill-active" : ""}`}
              onClick={() => setHasTextOnly((prev) => !prev)}
            >
              Text
            </button>
            <button
              type="button"
              className={`filter-pill ${hasFacesOnly ? "filter-pill-active" : ""}`}
              onClick={() => setHasFacesOnly((prev) => !prev)}
            >
              People
            </button>
          </div>

          <button
            type="button"
            className={`secondary-btn ${
              showFilters || detailedFilterCount > 0 ? "btn-active" : ""
            }`}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            Filters{detailedFilterCount > 0 ? ` (${detailedFilterCount})` : ""}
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
            {selectionMode ? "Done" : "Select"}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="detailed-filters-panel" aria-label="Detailed filters">
          <div className="detailed-filters-grid">
            <div className="filter-group">
              <div className="filter-group-label">Date</div>
              <div className="filter-chip-row">
                <button
                  type="button"
                  className={`mini-chip ${!dateFrom && !dateTo ? "mini-chip-active" : ""}`}
                  onClick={() => applyDatePreset("any")}
                >
                  Any Time
                </button>
                <button
                  type="button"
                  className="mini-chip"
                  onClick={() => applyDatePreset("today")}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="mini-chip"
                  onClick={() => applyDatePreset("7d")}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  className="mini-chip"
                  onClick={() => applyDatePreset("30d")}
                >
                  30 Days
                </button>
                <button
                  type="button"
                  className="mini-chip"
                  onClick={() => applyDatePreset("month")}
                >
                  This Month
                </button>
                {availableYears.slice(0, 5).map((item) => {
                  const isYearActive =
                    dateFrom === `${item.year}-01-01` &&
                    dateTo === `${item.year}-12-31`;
                  return (
                    <button
                      key={item.year}
                      type="button"
                      className={`mini-chip ${isYearActive ? "mini-chip-active" : ""}`}
                      onClick={() => applyYearFilter(item.year)}
                    >
                      {item.year}
                    </button>
                  );
                })}
              </div>
              <div className="date-range-inputs">
                <label className="date-input-field">
                  <span>From</span>
                  <input
                    type="date"
                    className="text-input"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <label className="date-input-field">
                  <span>To</span>
                  <input
                    type="date"
                    className="text-input"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Faces in Photo</div>
              <div className="filter-chip-row">
                <button
                  type="button"
                  className={`mini-chip ${
                    faceFilterMode === "any" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => {
                    setFaceFilterMode("any");
                    setExactFaceCount("");
                  }}
                >
                  Any
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    faceFilterMode === "exact" && exactFaceCount === "0"
                      ? "mini-chip-active"
                      : ""
                  }`}
                  onClick={() => {
                    setFaceFilterMode("exact");
                    setExactFaceCount("0");
                  }}
                >
                  No Faces (0)
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    faceFilterMode === "exact" && exactFaceCount === "1"
                      ? "mini-chip-active"
                      : ""
                  }`}
                  onClick={() => {
                    setFaceFilterMode("exact");
                    setExactFaceCount("1");
                  }}
                >
                  1 Face
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    faceFilterMode === "exact" && exactFaceCount === "2"
                      ? "mini-chip-active"
                      : ""
                  }`}
                  onClick={() => {
                    setFaceFilterMode("exact");
                    setExactFaceCount("2");
                  }}
                >
                  2 Faces
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    faceFilterMode === "min3" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => {
                    setFaceFilterMode("min3");
                    setExactFaceCount("");
                  }}
                >
                  3+ Group
                </button>
              </div>
              <label className="exact-face-input-row">
                <span>Exact face count:</span>
                <input
                  type="number"
                  min="0"
                  max="50"
                  className="text-input exact-face-input"
                  placeholder="e.g. 4"
                  value={faceFilterMode === "exact" ? exactFaceCount : ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      setFaceFilterMode("any");
                      setExactFaceCount("");
                    } else {
                      setFaceFilterMode("exact");
                      setExactFaceCount(val);
                    }
                  }}
                />
              </label>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Orientation</div>
              <div className="filter-chip-row">
                {[
                  { id: "", label: "All" },
                  { id: "landscape", label: "Landscape" },
                  { id: "portrait", label: "Portrait" },
                  { id: "square", label: "Square" },
                ].map((opt) => (
                  <button
                    key={opt.id || "all"}
                    type="button"
                    className={`mini-chip ${
                      orientation === opt.id ? "mini-chip-active" : ""
                    }`}
                    onClick={() => setOrientation(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Folder & Camera</div>
              <div className="filter-select-stack">
                <select
                  className="select-input"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  aria-label="Filter by folder"
                >
                  <option value="">All Folders</option>
                  {availableFolders.map((item) => (
                    <option key={item.folder} value={item.folder}>
                      {item.folder} ({item.count})
                    </option>
                  ))}
                </select>
                <select
                  className="select-input"
                  value={camera}
                  onChange={(e) => setCamera(e.target.value)}
                  aria-label="Filter by camera"
                >
                  <option value="">All Cameras</option>
                  {availableCameras.map((item) => (
                    <option key={item.camera} value={item.camera}>
                      {item.camera} ({item.count})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {detailedFilterCount > 0 && (
            <div className="detailed-filters-footer">
              <button
                type="button"
                className="secondary-btn"
                onClick={resetDetailedFilters}
              >
                Reset Detailed Filters
              </button>
            </div>
          )}
        </div>
      )}

      {selectedPersons.length > 0 && (
        <div className="active-people-bar">
          <span className="active-people-label">Showing together:</span>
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
          <button
            type="button"
            className="secondary-btn person-mini-btn"
            onClick={onClearPersons}
          >
            Clear
          </button>
        </div>
      )}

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

      {photosQuery.isLoading && (
        <div className="empty-state-card">Loading your photos...</div>
      )}

      {photosQuery.isError && (
        <div className="empty-state-card text-error">
          Could not load photos: {photosQuery.error?.message || "Unknown error"}
        </div>
      )}

      {!photosQuery.isLoading && !photosQuery.isError && photos.length === 0 && (
        <div className="empty-state-card">
          <h2>{hasActiveFilters ? "No Matching Photos" : "Your Library Is Empty"}</h2>
          <p>
            {hasActiveFilters
              ? "Try adjusting or clearing your active search or filters."
              : "Scan your computer's standard photo folders or add extra folders manually."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setFavoriteOnly(false);
                setHasTextOnly(false);
                setHasFacesOnly(false);
                resetDetailedFilters();
                onClearPersons();
                if (activeAlbum) onClearAlbum();
              }}
            >
              Clear Filters
            </button>
          ) : (
            <div className="dev-actions-row">
              <button
                type="button"
                className="primary-btn"
                disabled={isSyncing}
                onClick={onSyncFolders}
              >
                {isSyncing ? "Scanning Folders..." : "Scan Computer Folders"}
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={onGoImport}
              >
                Add Files Manually
              </button>
            </div>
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
