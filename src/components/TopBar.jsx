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
  onGoImport,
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
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onGoHome();
            }
          }}
        >
          <span>AI</span>
          <span className="brand-text-muted">Gallery</span>
        </div>

        <div className="search-bar-group">
          <span className="search-icon" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7.5" />
              <path d="M20 20l-4.2-4.2" />
            </svg>
          </span>
          <input
            type="search"
            className="search-input"
            placeholder={
              searchMode === "semantic"
                ? 'Describe a scene (e.g. "night street", "beach sunset")'
                : "Search photos, folders, or text inside images"
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search photos"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              title="Clear search"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
          <div
            className="search-mode-segmented"
            role="group"
            aria-label="Search mode"
          >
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
          className="topbar-action-btn"
          onClick={onGoImport}
          title="Import photos or folders"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Import</span>
        </button>

        <button
          type="button"
          className="primary-btn"
          disabled={isSyncing}
          onClick={onSyncFolders}
          title="Scan local photo folders"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isSyncing ? "spin-icon" : ""}
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>{isSyncing ? "Syncing..." : "Sync Folders"}</span>
        </button>
      </div>
    </header>
  );
}
