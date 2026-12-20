import { useEffect, useState } from "react";
import {
  useAlbums,
  useCreateAlbum,
  useUpdateAlbumPhotos,
} from "../hooks/useAlbums";

export function AddToAlbumModal({ photoIds, onClose, onSuccess }) {
  const [newTitle, setNewTitle] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const albumsQuery = useAlbums();
  const createAlbum = useCreateAlbum();
  const updateAlbumPhotos = useUpdateAlbumPhotos();

  const albums =
    albumsQuery.data?.pages?.flatMap((page) => page.results || []) || [];

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleCreateAndAdd = async (event) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setErrorMsg("");
    try {
      await createAlbum.mutateAsync({ title: trimmed, photoIds });
      (onSuccess || onClose)();
    } catch (err) {
      setErrorMsg(err?.message || "Failed creating album.");
    }
  };

  const handlePickAlbum = async (albumId) => {
    setErrorMsg("");
    try {
      await updateAlbumPhotos.mutateAsync({
        albumId,
        photoIds,
        action: "add",
      });
      (onSuccess || onClose)();
    } catch (err) {
      setErrorMsg(err?.message || "Failed adding photos to album.");
    }
  };

  const isBusy = createAlbum.isPending || updateAlbumPhotos.isPending;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3>Add {photoIds.length} photo(s) to Album</h3>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onClose}
            aria-label="Close"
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

        <form className="modal-create-form" onSubmit={handleCreateAndAdd}>
          <input
            type="text"
            className="text-input"
            placeholder="Create new album title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            disabled={isBusy}
          />
          <button
            type="submit"
            className="primary-btn"
            disabled={isBusy || !newTitle.trim()}
          >
            Create &amp; Add
          </button>
        </form>

        {errorMsg && (
          <div className="notice-banner text-error" role="alert">
            {errorMsg}
          </div>
        )}

        <div className="modal-album-list">
          {albumsQuery.isError && (
            <p className="modal-empty text-error">
              Could not load albums: {albumsQuery.error?.message || "Unknown error"}
            </p>
          )}
          {!albumsQuery.isError && albums.length === 0 && (
            <p className="modal-empty">No existing albums yet.</p>
          )}
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              className="modal-album-item"
              disabled={isBusy}
              onClick={() => handlePickAlbum(album.id)}
            >
              <span>{album.title}</span>
              <span className="modal-album-count">{album.photo_count}</span>
            </button>
          ))}
          {albumsQuery.hasNextPage && (
            <button
              type="button"
              className="secondary-btn"
              disabled={albumsQuery.isFetchingNextPage}
              onClick={() => albumsQuery.fetchNextPage()}
            >
              {albumsQuery.isFetchingNextPage ? "Loading..." : "Load More Albums"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
