export function TopBar({
  healthQuery,
  aiStats,
  libraryStatus,
  isSyncing,
  onSyncFolders,
  searchQuery,
  searchMode,
  onSearchModeChange,
  onSearchChange,
  onGoHome,
  onNavigateImport,
}) {
  const { data, isLoading, isError } = healthQuery;
  const isOffline = !isLoading && (isError || data?.status !== "ok");

  const activeIndexing =
    (aiStats?.pending || 0) +
    (aiStats?.processing || 0) +
    (aiStats?.media_pending || 0);
  const showSyncBadge = !isOffline && (isSyncing || activeIndexing > 0);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div
          className="brand"
          onClick={onGoHome}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter") onGoHome();
          }}
        >
          <span className="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </span>
          <span>AI Gallery</span>
        </div>

        <div className="search-bar-group">
          <span className="search-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </span>
          <input
            type="search"
            className="search-input"
            placeholder={
              searchMode === "semantic"
                ? 'Describe a scene (e.g. "night street", "beach sunset")...'
                : "Search photos, folders, or text inside images..."
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search photos"
          />
          <div className="search-mode-segmented" role="group" aria-label="Search mode">
            <button
              type="button"
              className={`search-mode-pill ${
                searchMode === "keyword" ? "search-mode-pill-active" : ""
              }`}
              onClick={() => onSearchModeChange("keyword")}
            >
              Text
            </button>
            <button
              type="button"
              className={`search-mode-pill ${
                searchMode === "semantic" ? "search-mode-pill-active" : ""
              }`}
              onClick={() => onSearchModeChange("semantic")}
            >
              Visual AI
            </button>
          </div>
        </div>
      </div>

      <div className="topbar-right">
        {isOffline && (
          <span className="status-badge status-error">
            <span className="status-indicator" aria-hidden="true" />
            Offline
          </span>
        )}

        {showSyncBadge && (
          <span className="status-badge status-syncing">
            <span className="status-indicator" aria-hidden="true" />
            {libraryStatus?.status === "scanning"
              ? `Scanning (${libraryStatus.files_seen || 0})`
              : `Indexing ${aiStats?.completed || 0}/${aiStats?.total || 0}`}
          </span>
        )}

        <button
          type="button"
          className="secondary-btn"
          onClick={onNavigateImport}
        >
          + Add Photos
        </button>
        <button
          type="button"
          className="primary-btn"
          disabled={isSyncing}
          onClick={onSyncFolders}
        >
          {isSyncing ? "Scanning..." : "Sync Folders"}
        </button>
      </div>
    </header>
  );
}
