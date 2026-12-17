import { useState } from "react";
import {
  useAlbums,
  useCreateAlbum,
  useUpdateAlbumPhotos,
} from "../hooks/useAlbums";

export function AddToAlbumModal({ photoIds, onClose }) {
  const [newTitle, setNewTitle] = useState("");
  const albumsQuery = useAlbums();
  const createAlbum = useCreateAlbum();
  const updateAlbumPhotos = useUpdateAlbumPhotos();

  const albums =
    albumsQuery.data?.pages?.flatMap((page) => page.results || []) || [];

  const handleCreateAndAdd = async (event) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    await createAlbum.mutateAsync({ title: trimmed, photoIds });
    onClose();
  };

  const handlePickAlbum = async (albumId) => {
    await updateAlbumPhotos.mutateAsync({
      albumId,
      photoIds,
      action: "add",
    });
    onClose();
  };

  const isBusy = createAlbum.isPending || updateAlbumPhotos.isPending;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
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

        <div className="modal-album-list">
          {albums.length === 0 && (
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
        </div>
      </div>
    </div>
  );
}
