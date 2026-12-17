import { useState } from "react";
import { resolveMediaUrl } from "../api/photos";
import {
  useBulkDeletePeople,
  useDeletePerson,
  useMergePeople,
  usePeople,
  useReclusterPeople,
  useRenamePerson,
} from "../hooks/usePeople";

function describeThreshold(value) {
  if (value <= 0.48) return "Strict";
  if (value <= 0.62) return "Balanced";
  return "Broad";
}

export function PeoplePage({ onFilterPhotosByPeople }) {
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [editingPerson, setEditingPerson] = useState(null);
  const [nameInput, setNameInput] = useState("");
  const [showReclusterModal, setShowReclusterModal] = useState(false);
  const [threshold, setThreshold] = useState(0.58);
  const [keepNamed, setKeepNamed] = useState(true);
  const [feedback, setFeedback] = useState("");

  const peopleQuery = usePeople();
  const renamePerson = useRenamePerson();
  const mergePeople = useMergePeople();
  const reclusterPeople = useReclusterPeople();
  const deletePerson = useDeletePerson();
  const bulkDeletePeople = useBulkDeletePeople();

  const people =
    peopleQuery.data?.pages?.flatMap((page) => page.results || []) || [];

  const isMutating =
    renamePerson.isPending ||
    mergePeople.isPending ||
    reclusterPeople.isPending ||
    deletePerson.isPending ||
    bulkDeletePeople.isPending;

  const toggleSelect = (personId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(personId)) {
        next.delete(personId);
      } else {
        next.add(personId);
      }
      return next;
    });
  };

  const handleOpenRename = (person) => {
    setEditingPerson(person);
    setNameInput(person.name || "");
  };

  const handleRenameSubmit = async (event) => {
    event.preventDefault();
    if (!editingPerson) return;
    await renamePerson.mutateAsync({
      clusterId: editingPerson.id,
      name: nameInput.trim() || null,
    });
    setEditingPerson(null);
    setNameInput("");
  };

  const handleFilterTogether = () => {
    const picked = people.filter((p) => selectedIds.has(p.id));
    if (picked.length > 0) {
      onFilterPhotosByPeople(picked);
    }
  };

  const handleMergeSelected = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2) return;
    if (
      !window.confirm(
        `Merge ${ids.length} selected people into one person?`
      )
    ) {
      return;
    }
    const [targetClusterId, ...sourceClusterIds] = ids;
    await mergePeople.mutateAsync({ targetClusterId, sourceClusterIds });
    setSelectedIds(new Set());
    setFeedback(`Merged ${ids.length} groups into one person.`);
  };

  const handleDeleteSingle = async (person) => {
    const label = person.name || "this unnamed face";
    if (
      !window.confirm(
        `Remove "${label}" from People? Your photos will stay in the gallery.`
      )
    ) {
      return;
    }
    await deletePerson.mutateAsync(person.id);
    setSelectedIds((prev) => {
      if (!prev.has(person.id)) return prev;
      const next = new Set(prev);
      next.delete(person.id);
      return next;
    });
    setFeedback(`Removed "${label}" from People.`);
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (
      !window.confirm(
        `Remove ${ids.length} selected person/face group(s) from People? Your photos will stay in the gallery.`
      )
    ) {
      return;
    }
    const res = await bulkDeletePeople.mutateAsync(ids);
    setSelectedIds(new Set());
    setFeedback(
      `Removed ${res?.deleted_count ?? ids.length} face group(s) from People.`
    );
  };

  const handleRunRecluster = async (event) => {
    event.preventDefault();
    const summary = await reclusterPeople.mutateAsync({
      threshold,
      resetAll: !keepNamed,
    });
    setSelectedIds(new Set());
    setShowReclusterModal(false);
    setFeedback(
      `Regrouped ${summary?.total_processed ?? 0} face(s): ${
        summary?.assigned_existing ?? 0
      } matched existing, ${summary?.created_clusters ?? 0} new group(s).`
    );
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">People</h1>
          <p className="page-subtitle">
            Click faces to select for filtering together, merging, or removing
            unwanted detections.
          </p>
        </div>

        <div className="people-header-actions">
          <button
            type="button"
            className="secondary-btn"
            disabled={isMutating}
            onClick={() => setShowReclusterModal(true)}
          >
            Regroup Faces
          </button>
        </div>
      </div>

      {feedback && (
        <div className="people-feedback-banner">
          <span>{feedback}</span>
          <button
            type="button"
            className="person-chip-remove"
            onClick={() => setFeedback("")}
            aria-label="Dismiss notice"
          >
            ×
          </button>
        </div>
      )}

      {selectedIds.size > 0 && (
        <div className="selection-toolbar">
          <div className="selection-info">
            <strong>{selectedIds.size}</strong> selected
          </div>
          <div className="selection-actions">
            <button
              type="button"
              className="primary-btn"
              disabled={isMutating}
              onClick={handleFilterTogether}
            >
              Photos Together ({selectedIds.size})
            </button>
            {selectedIds.size >= 2 && (
              <button
                type="button"
                className="secondary-btn"
                disabled={isMutating}
                onClick={handleMergeSelected}
              >
                Merge Selected
              </button>
            )}
            <button
              type="button"
              className="danger-btn"
              disabled={isMutating}
              onClick={handleDeleteSelected}
            >
              Delete Selected ({selectedIds.size})
            </button>
            <button
              type="button"
              className="secondary-btn"
              disabled={isMutating}
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {peopleQuery.isLoading && (
        <div className="empty-state-card">Loading detected people...</div>
      )}

      {!peopleQuery.isLoading && people.length === 0 && (
        <div className="empty-state-card">
          <h2>No Faces Detected Yet</h2>
          <p>
            Sync folders containing people. Detected faces will automatically
            group here after background processing completes.
          </p>
        </div>
      )}

      {people.length > 0 && (
        <>
          <div className="people-grid">
            {people.map((person) => {
              const isSelected = selectedIds.has(person.id);
              const displayName = person.name || "Unknown Person";
              return (
                <div
                  key={person.id}
                  className={`person-card ${
                    isSelected ? "person-card-selected" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="person-delete-btn"
                    title="Remove from People"
                    aria-label={`Remove ${displayName}`}
                    disabled={isMutating}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSingle(person);
                    }}
                  >
                    ×
                  </button>

                  <div
                    className="person-avatar-wrap"
                    onClick={() => toggleSelect(person.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") toggleSelect(person.id);
                    }}
                  >
                    {person.cover_face_url ? (
                      <img
                        src={resolveMediaUrl(person.cover_face_url)}
                        alt={displayName}
                        className="person-avatar"
                      />
                    ) : (
                      <div className="person-avatar-placeholder">?</div>
                    )}
                    {isSelected && <span className="person-check">✓</span>}
                  </div>

                  <div className="person-name" title={displayName}>
                    {displayName}
                  </div>
                  <div className="person-meta">{person.photo_count} photo(s)</div>

                  <div className="person-card-actions">
                    <button
                      type="button"
                      className="secondary-btn person-mini-btn"
                      onClick={() => onFilterPhotosByPeople([person])}
                    >
                      View Photos
                    </button>
                    <button
                      type="button"
                      className="secondary-btn person-mini-btn"
                      onClick={() => handleOpenRename(person)}
                    >
                      Rename
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {peopleQuery.hasNextPage && (
            <div className="people-load-more">
              <button
                type="button"
                className="secondary-btn"
                disabled={peopleQuery.isFetchingNextPage}
                onClick={() => peopleQuery.fetchNextPage()}
              >
                {peopleQuery.isFetchingNextPage
                  ? "Loading more people..."
                  : `Load More People (${people.length} loaded)`}
              </button>
            </div>
          )}
        </>
      )}

      {editingPerson && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Rename Person</h3>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setEditingPerson(null)}
              >
                ✕
              </button>
            </div>
            <form className="modal-create-form" onSubmit={handleRenameSubmit}>
              <input
                type="text"
                className="text-input"
                placeholder="Enter person name..."
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                autoFocus
              />
              <button
                type="submit"
                className="primary-btn"
                disabled={renamePerson.isPending}
              >
                Save
              </button>
            </form>
          </div>
        </div>
      )}

      {showReclusterModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Regroup Faces</h3>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setShowReclusterModal(false)}
              >
                ✕
              </button>
            </div>

            <form className="recluster-form" onSubmit={handleRunRecluster}>
              <p className="recluster-desc">
                Adjust how closely faces need to match to be grouped under the
                same person.
              </p>

              <div className="recluster-slider-block">
                <div className="recluster-slider-header">
                  <span>Matching Sensitivity</span>
                  <span className="recluster-badge">
                    {describeThreshold(threshold)} ({threshold.toFixed(2)})
                  </span>
                </div>
                <input
                  type="range"
                  className="recluster-range"
                  min="0.40"
                  max="0.76"
                  step="0.02"
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
                <div className="recluster-scale-labels">
                  <span>Strict (fewer merges)</span>
                  <span>Broad (more merges)</span>
                </div>
              </div>

              <label className="recluster-checkbox-row">
                <input
                  type="checkbox"
                  checked={keepNamed}
                  onChange={(e) => setKeepNamed(e.target.checked)}
                />
                <span>Keep my named people and only regroup unnamed faces</span>
              </label>

              <div className="recluster-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowReclusterModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={reclusterPeople.isPending}
                >
                  {reclusterPeople.isPending ? "Regrouping..." : "Regroup Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
