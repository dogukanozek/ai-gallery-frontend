import { useCallback, useEffect, useMemo, useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import { AddToAlbumModal } from "../components/AddToAlbumModal";
import { Lightbox } from "../components/Lightbox";
import { SelectionToolbar } from "../components/SelectionToolbar";
import { VirtualPhotoGrid } from "../components/VirtualPhotoGrid";
import {
  useBulkDeletePhotos,
  useBulkFavoritePhotos,
  useFilterOptions,
  useHybridSearch,
  useHybridSearchSession,
  useInfinitePhotos,
  useTogglePhotoFavorite,
} from "../hooks/usePhotos";

function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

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
  favoriteOnly = false,
  textFilter = null,
  hasFacesOnly = false,
  onToggleFavoriteOnly,
  onTextFilterChange,
  onToggleHasFacesOnly,
  onResetQuickFilters,
  onClearAlbum,
  onRemovePerson,
  onClearPersons,
  onClearSearch,
  onGoImport,
  onSyncFolders,
  isSyncing = false,
}) {
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [faceFilterMode, setFaceFilterMode] = useState("any"); // any | exact | min3
  const [exactFaceCount, setExactFaceCount] = useState("");
  const [folder, setFolder] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [activePhotoId, setActivePhotoId] = useState(null);
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [deepVlmRequested, setDeepVlmRequested] = useState(false);
  const [actionError, setActionError] = useState("");

  const selectionMode = selectedIds.size > 0;
  const debouncedQuery = useDebouncedValue(searchQuery, 300);

  const selectedPersonIds = useMemo(
    () => selectedPersons.map((p) => p.id),
    [selectedPersons]
  );

  const isSemanticActive =
    searchMode === "semantic" && (debouncedQuery || "").trim().length >= 2;

  useEffect(() => {
    setDeepVlmRequested(false);
  }, [
    debouncedQuery,
    searchMode,
    favoriteOnly,
    activeAlbum?.id,
    textFilter,
    hasFacesOnly,
    selectedPersonIds.join(","),
    dateFrom,
    dateTo,
    folder,
  ]);

  const computedFaceCount =
    faceFilterMode === "exact" && exactFaceCount !== "" ? exactFaceCount : null;
  const computedMinFaces = faceFilterMode === "min3" ? 3 : null;

  const filters = useMemo(
    () => ({
      favorite: favoriteOnly ? true : null,
      search: searchMode === "keyword" ? debouncedQuery : "",
      semanticQuery: isSemanticActive ? debouncedQuery : "",
      album: activeAlbum?.id || null,
      hasText: textFilter,
      hasFaces: hasFacesOnly ? true : null,
      persons: selectedPersonIds,
      dateFrom,
      dateTo,
      faceCount: computedFaceCount,
      minFaces: computedMinFaces,
      folder,
      sort: sortOrder,
    }),
    [
      favoriteOnly,
      searchMode,
      isSemanticActive,
      debouncedQuery,
      activeAlbum?.id,
      textFilter,
      hasFacesOnly,
      selectedPersonIds,
      dateFrom,
      dateTo,
      computedFaceCount,
      computedMinFaces,
      folder,
      sortOrder,
    ]
  );

  const photosQuery = useInfinitePhotos(filters, { enabled: !isSemanticActive });
  const hybridQuery = useHybridSearch(
    {
      query: debouncedQuery,
      deepVlm: deepVlmRequested,
      favorite: favoriteOnly ? true : null,
      album: activeAlbum?.id || null,
      hasText: textFilter,
      hasFaces: hasFacesOnly ? true : null,
      persons: selectedPersonIds,
      dateFrom,
      dateTo,
      folder,
    },
    isSemanticActive
  );
  const vlmSessionId = hybridQuery.data?.vlm_session_id || null;
  const hybridSessionQuery = useHybridSearchSession(
    vlmSessionId,
    Boolean(isSemanticActive && vlmSessionId)
  );
  const filterOptionsQuery = useFilterOptions();
  const toggleFavorite = useTogglePhotoFavorite();
  const bulkFavorite = useBulkFavoritePhotos();
  const bulkDelete = useBulkDeletePhotos();

  const photos = useMemo(() => {
    if (isSemanticActive) {
      if (
        hybridSessionQuery.data?.status === "completed" &&
        Array.isArray(hybridSessionQuery.data.results)
      ) {
        return hybridSessionQuery.data.results;
      }
      return hybridQuery.data?.results || [];
    }
    return photosQuery.data?.pages?.flatMap((page) => page.results || []) || [];
  }, [isSemanticActive, hybridSessionQuery.data, hybridQuery.data, photosQuery.data]);

  const activeLoading = isSemanticActive ? hybridQuery.isLoading : photosQuery.isLoading;
  const activeError = isSemanticActive ? hybridQuery.isError : photosQuery.isError;
  const activeErrorObj = isSemanticActive ? hybridQuery.error : photosQuery.error;
  const vlmSessionStatus = hybridSessionQuery.isError
    ? "failed"
    : hybridSessionQuery.data?.status || hybridQuery.data?.vlm_status || "idle";

  const filterKey = JSON.stringify({
    searchMode,
    debouncedQuery,
    album: activeAlbum?.id || null,
    favoriteOnly,
    textFilter,
    hasFacesOnly,
    persons: selectedPersonIds,
    dateFrom,
    dateTo,
    computedFaceCount,
    computedMinFaces,
    folder,
    sortOrder,
  });

  useEffect(() => {
    setSelectedIds(new Set());
    setActivePhotoId(null);
    setActionError("");
  }, [filterKey]);

  const handleToggleSelect = useCallback((photoId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  }, []);

  const handleToggleSelectGroup = useCallback((photoIds) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = photoIds.every((id) => next.has(id));
      if (allSelected) {
        photoIds.forEach((id) => next.delete(id));
      } else {
        photoIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(new Set(photos.map((p) => p.id)));
  }, [photos]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleBulkFavorite = async (isFavorite) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    setActionError("");
    try {
      await bulkFavorite.mutateAsync({ photoIds: ids, isFavorite });
    } catch (err) {
      setActionError(err?.message || "Failed updating favorites.");
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!window.confirm(`Remove ${ids.length} selected photo(s) from the gallery?`)) {
      return;
    }
    setActionError("");
    try {
      await bulkDelete.mutateAsync(ids);
      handleClearSelection();
    } catch (err) {
      setActionError(err?.message || "Failed deleting selected photos.");
    }
  };

  const handleOpenPhoto = useCallback((photo) => {
    setActivePhotoId(photo.id);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!isSemanticActive) photosQuery.fetchNextPage();
  }, [isSemanticActive, photosQuery]);

  const activeDatePreset = useMemo(() => {
    if (!dateFrom && !dateTo) return "any";
    const now = new Date();
    const todayStr = toIsoDate(now);
    if (dateFrom === todayStr && dateTo === todayStr) return "today";
    const start7 = new Date(now);
    start7.setDate(start7.getDate() - 6);
    if (dateFrom === toIsoDate(start7) && dateTo === todayStr) return "7d";
    const start30 = new Date(now);
    start30.setDate(start30.getDate() - 29);
    if (dateFrom === toIsoDate(start30) && dateTo === todayStr) return "30d";
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    if (dateFrom === toIsoDate(monthStart) && dateTo === todayStr) return "month";
    const yearMatch = dateFrom.match(/^(\d{4})-01-01$/);
    if (yearMatch && dateTo === `${yearMatch[1]}-12-31`) {
      return `year:${yearMatch[1]}`;
    }
    return "custom";
  }, [dateFrom, dateTo]);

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
    setFolder("");
    onTextFilterChange(null);
  };

  const detailedFilterCount = [
    Boolean(dateFrom || dateTo),
    faceFilterMode !== "any",
    Boolean(folder),
    textFilter !== null,
  ].filter(Boolean).length;

  const activePhotoIndex = useMemo(
    () => (activePhotoId ? photos.findIndex((p) => p.id === activePhotoId) : -1),
    [activePhotoId, photos]
  );
  const activePhoto = activePhotoIndex >= 0 ? photos[activePhotoIndex] : null;

  const isBusy = bulkFavorite.isPending || bulkDelete.isPending;
  const hasActiveFilters = Boolean(
    searchQuery ||
      favoriteOnly ||
      textFilter !== null ||
      hasFacesOnly ||
      selectedPersons.length > 0 ||
      activeAlbum ||
      detailedFilterCount > 0
  );

  const isDefaultFilter =
    !favoriteOnly && textFilter === null && !hasFacesOnly;
  const filterOptions = filterOptionsQuery.data || {};
  const availableYears = filterOptions.years || [];
  const availableFolders = filterOptions.folders || [];

  const headerTitle = activeAlbum
    ? activeAlbum.title
    : favoriteOnly && textFilter === null && !hasFacesOnly
    ? "Favorites"
    : textFilter === true && !favoriteOnly && !hasFacesOnly
    ? "Documents & Text"
    : null;

  return (
    <section className="gallery-page">
      <div className="gallery-header">
        <div className="gallery-title-group">
          {activeAlbum && (
            <button
              type="button"
              className="icon-circle-btn"
              onClick={onClearAlbum}
              title="Back to all photos"
              aria-label="Back to all photos"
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
          )}
          {headerTitle && <h1 className="page-title">{headerTitle}</h1>}
          <div className="filter-pills-group" role="group" aria-label="Quick filters">
            <button
              type="button"
              className={`filter-pill ${isDefaultFilter ? "filter-pill-active" : ""}`}
              onClick={onResetQuickFilters}
            >
              All
            </button>
            <button
              type="button"
              className={`filter-pill ${favoriteOnly ? "filter-pill-active" : ""}`}
              onClick={onToggleFavoriteOnly}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill={favoriteOnly ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              Favorites
            </button>
            <button
              type="button"
              className={`filter-pill ${textFilter === true ? "filter-pill-active" : ""}`}
              onClick={() =>
                onTextFilterChange(textFilter === true ? null : true)
              }
            >
              Text
            </button>
            <button
              type="button"
              className={`filter-pill ${textFilter === false ? "filter-pill-active" : ""}`}
              onClick={() =>
                onTextFilterChange(textFilter === false ? null : false)
              }
            >
              No Text
            </button>
            <button
              type="button"
              className={`filter-pill ${hasFacesOnly ? "filter-pill-active" : ""}`}
              onClick={onToggleHasFacesOnly}
            >
              People
            </button>
          </div>
        </div>

        <div className="gallery-controls">
          <button
            type="button"
            className={`secondary-btn ${
              showFilters || detailedFilterCount > 0 ? "btn-active" : ""
            }`}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filters</span>
            {detailedFilterCount > 0 && (
              <span className="filter-count-badge">{detailedFilterCount}</span>
            )}
          </button>

          <div className="sort-segmented" role="group" aria-label="Sort order">
            <button
              type="button"
              className={`sort-segment-btn ${
                sortOrder === "newest" ? "sort-segment-btn-active" : ""
              }`}
              onClick={() => setSortOrder("newest")}
              aria-pressed={sortOrder === "newest"}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M19 12l-7 7-7-7" />
              </svg>
              Newest First
            </button>
            <button
              type="button"
              className={`sort-segment-btn ${
                sortOrder === "oldest" ? "sort-segment-btn-active" : ""
              }`}
              onClick={() => setSortOrder("oldest")}
              aria-pressed={sortOrder === "oldest"}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              Oldest First
            </button>
          </div>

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
            <div className="filter-group filter-group-date">
              <div className="filter-group-header">
                <span className="filter-group-label">Date</span>
                {(dateFrom || dateTo) && (
                  <button
                    type="button"
                    className="filter-clear-link"
                    onClick={() => applyDatePreset("any")}
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="filter-chip-row">
                <button
                  type="button"
                  className={`mini-chip ${
                    activeDatePreset === "any" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => applyDatePreset("any")}
                >
                  Any Time
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    activeDatePreset === "today" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => applyDatePreset("today")}
                >
                  Today
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    activeDatePreset === "7d" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => applyDatePreset("7d")}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    activeDatePreset === "30d" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => applyDatePreset("30d")}
                >
                  30 Days
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    activeDatePreset === "month" ? "mini-chip-active" : ""
                  }`}
                  onClick={() => applyDatePreset("month")}
                >
                  This Month
                </button>
                {availableYears.slice(0, 5).map((item) => {
                  const isYearActive = activeDatePreset === `year:${item.year}`;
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
                    className="text-input date-picker-input"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <span className="date-range-sep" aria-hidden="true">–</span>
                <label className="date-input-field">
                  <span>To</span>
                  <input
                    type="date"
                    className="text-input date-picker-input"
                    value={dateTo}
                    min={dateFrom || undefined}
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
                  No Faces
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
              <div className="filter-group-label">Text in Photo</div>
              <div className="filter-chip-row">
                <button
                  type="button"
                  className={`mini-chip ${
                    textFilter === null ? "mini-chip-active" : ""
                  }`}
                  onClick={() => onTextFilterChange(null)}
                >
                  Any
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    textFilter === true ? "mini-chip-active" : ""
                  }`}
                  onClick={() => onTextFilterChange(true)}
                >
                  With Text
                </button>
                <button
                  type="button"
                  className={`mini-chip ${
                    textFilter === false ? "mini-chip-active" : ""
                  }`}
                  onClick={() => onTextFilterChange(false)}
                >
                  No Text
                </button>
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Folder</div>
              <div className="filter-select-stack">
                <select
                  className="select-input select-styled"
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
              </div>
            </div>
          </div>

          {detailedFilterCount > 0 && (
            <div className="detailed-filters-footer">
              <span className="detailed-filters-summary">
                {detailedFilterCount} active filter{detailedFilterCount > 1 ? "s" : ""}
              </span>
              <button
                type="button"
                className="secondary-btn filter-reset-btn"
                onClick={resetDetailedFilters}
              >
                Reset Filters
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

      {isSemanticActive && hybridQuery.data && (
        <div
          className="person-filter-banner"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span className="person-filter-chip">
              {photos.length} result{photos.length === 1 ? "" : "s"}
            </span>
            {hybridQuery.data.parsed?.date_from && (
              <span className="person-filter-chip">
                {hybridQuery.data.parsed.date_from} → {hybridQuery.data.parsed.date_to}
              </span>
            )}
            {(hybridQuery.data.parsed?.person_names || []).map((name) => (
              <span key={name} className="person-filter-chip">
                {name}
              </span>
            ))}
          </div>
          {hybridQuery.data.intent !== "EXACT_FILTER" &&
            photos.length > 0 &&
            (vlmSessionStatus === "idle" ? (
              <button
                type="button"
                className="secondary-btn person-mini-btn"
                onClick={() => setDeepVlmRequested(true)}
              >
                Deep Search
              </button>
            ) : vlmSessionStatus === "pending" ? (
              <button
                type="button"
                className="secondary-btn person-mini-btn"
                disabled
              >
                Searching...
              </button>
            ) : vlmSessionStatus === "failed" ? (
              <span className="text-error" role="alert">
                Deep search failed
              </span>
            ) : null)}
        </div>
      )}

      {isSemanticActive && hybridQuery.data?.warning && (
        <div className="notice-banner" role="status">
          {hybridQuery.data.warning}
        </div>
      )}

      {actionError && (
        <div className="notice-banner text-error" role="alert">
          {actionError}
        </div>
      )}

      {activeLoading && (
        <div className="empty-state-card">Loading your photos...</div>
      )}

      {activeError && (
        <div className="empty-state-card text-error">
          Could not load photos: {activeErrorObj?.message || "Unknown error"}
        </div>
      )}

      {!activeLoading && !activeError && photos.length === 0 && (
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
                onResetQuickFilters();
                resetDetailedFilters();
                onClearPersons();
                if (onClearSearch) onClearSearch();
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
          groupByDate={!isSemanticActive}
          onToggleSelect={handleToggleSelect}
          onToggleSelectGroup={handleToggleSelectGroup}
          onOpenPhoto={handleOpenPhoto}
          hasNextPage={!isSemanticActive && Boolean(photosQuery.hasNextPage)}
          isFetchingNextPage={!isSemanticActive && photosQuery.isFetchingNextPage}
          onLoadMore={handleLoadMore}
        />
      )}

      {activePhoto && (
        <Lightbox
          photo={activePhoto}
          hasPrev={activePhotoIndex > 0}
          hasNext={activePhotoIndex < photos.length - 1}
          onPrev={() => {
            if (activePhotoIndex > 0) setActivePhotoId(photos[activePhotoIndex - 1].id);
          }}
          onNext={() => {
            if (activePhotoIndex < photos.length - 1) {
              setActivePhotoId(photos[activePhotoIndex + 1].id);
            }
          }}
          onClose={() => setActivePhotoId(null)}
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
          onClose={() => setShowAlbumModal(false)}
          onSuccess={() => {
            setShowAlbumModal(false);
            handleClearSelection();
          }}
        />
      )}
    </section>
  );
}
