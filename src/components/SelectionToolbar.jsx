export function SelectionToolbar({
  selectedCount,
  onSelectAll,
  onClear,
  onFavorite,
  onUnfavorite,
  onAddToAlbum,
  onDelete,
  isBusy,
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="selection-toolbar">
      <div className="selection-info">
        <button
          type="button"
          className="icon-circle-btn"
          disabled={isBusy}
          onClick={onClear}
          title="Clear selection"
          aria-label="Clear selection"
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
        <span>
          <strong>{selectedCount}</strong> selected
        </span>
      </div>

      <div className="selection-actions">
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onSelectAll}
        >
          Select All Loaded
        </button>
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onFavorite}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          Favorite
        </button>
        <button
          type="button"
          className="secondary-btn"
          disabled={isBusy}
          onClick={onUnfavorite}
        >
          Unfavorite
        </button>
        <button
          type="button"
          className="primary-btn"
          disabled={isBusy}
          onClick={onAddToAlbum}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add to Album
        </button>
        <button
          type="button"
          className="danger-btn"
          disabled={isBusy}
          onClick={onDelete}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
