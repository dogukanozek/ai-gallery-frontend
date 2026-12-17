const PRIMARY_NAV_ITEMS = [
  {
    id: "gallery",
    label: "Photos",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    ),
  },
  {
    id: "albums",
    label: "Albums",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    id: "people",
    label: "People",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

const SMART_NAV_ITEMS = [
  {
    id: "favorites",
    label: "Favorites",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
  },
  {
    id: "documents",
    label: "Text & Docs",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    ),
  },
  {
    id: "similar",
    label: "Similar Shots",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="8" y="8" width="13" height="13" rx="2" />
        <path d="M4 16H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1" />
      </svg>
    ),
  },
  {
    id: "import",
    label: "Library & Sync",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
];

function NavButton({ item, isActive, onSelect }) {
  return (
    <button
      type="button"
      className={`nav-item ${isActive ? "nav-item-active" : ""}`}
      onClick={() => onSelect(item.id)}
      title={item.label}
    >
      <span className="nav-icon" aria-hidden="true">
        {item.icon}
      </span>
      <span className="nav-label">{item.label}</span>
    </button>
  );
}

export function Sidebar({
  activeNavId,
  onSelectPage,
  aiStats,
  libraryStatus,
}) {
  const totalPhotos = aiStats?.total ?? 0;
  const completedPhotos = aiStats?.completed ?? 0;
  const isIndexing =
    (aiStats?.pending || 0) +
      (aiStats?.processing || 0) +
      (aiStats?.media_pending || 0) >
    0;
  const progressPct =
    totalPhotos > 0
      ? Math.min(100, Math.round((completedPhotos / totalPhotos) * 100))
      : 0;

  const rootLabels = (libraryStatus?.discovered_roots || [])
    .map((r) => r.label)
    .join(", ");

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <nav className="sidebar-nav">
        {PRIMARY_NAV_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            isActive={activeNavId === item.id}
            onSelect={onSelectPage}
          />
        ))}

        <div className="sidebar-section-label">Curated</div>

        {SMART_NAV_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            isActive={activeNavId === item.id}
            onSelect={onSelectPage}
          />
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="library-status-card"
          onClick={() => onSelectPage("import")}
        >
          <div className="library-status-top">
            <span>Local Library</span>
            <span className="library-status-count">
              {totalPhotos.toLocaleString()}
            </span>
          </div>

          <div className="library-status-sub">
            {libraryStatus?.status === "scanning"
              ? `Scanning (${libraryStatus.files_seen || 0} found)...`
              : isIndexing
              ? `AI indexing · ${progressPct}%`
              : rootLabels || "Auto-synced folders"}
          </div>

          {(isIndexing || libraryStatus?.status === "scanning") && (
            <div className="storage-progress-track">
              <div
                className="storage-progress-fill"
                style={{
                  width: `${
                    libraryStatus?.status === "scanning"
                      ? 35
                      : Math.max(8, progressPct)
                  }%`,
                }}
              />
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}
