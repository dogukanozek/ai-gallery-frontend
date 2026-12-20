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

const REGROUP_PRESETS = [
  {
    id: "strict",
    title: "Strict",
    badge: "High precision",
    description: "Only very certain matches. Best to avoid mixing lookalikes.",
    threshold: 0.46,
  },
  {
    id: "balanced",
    title: "Balanced",
    badge: "Recommended",
    description: "Best everyday balance for most personal photo libraries.",
    threshold: 0.58,
  },
  {
    id: "flexible",
    title: "Flexible",
    badge: "Wider match",
    description: "Groups side angles, sunglasses, lighting changes, and older shots.",
    threshold: 0.68,
  },
];

export function PeoplePage({ onFilterPhotosByPeople }) {
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [editingPerson, setEditingPerson] = useState(null);
  const [nameInput, setNameInput] = useState("");
  const [showReclusterModal, setShowReclusterModal] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("balanced");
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
    try {
      await renamePerson.mutateAsync({
        clusterId: editingPerson.id,
        name: nameInput.trim() || null,
      });
      setEditingPerson(null);
      setNameInput("");
    } catch (err) {
      setFeedback(err?.message || "Failed renaming person.");
    }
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
    // Prefer a named cluster as the merge target so user labels are preserved
    const selectedPeople = ids
      .map((id) => people.find((p) => p.id === id))
      .filter(Boolean);
    const preferredTarget =
      selectedPeople.find((p) => p.name && p.name.trim()) || selectedPeople[0];
    const targetClusterId = preferredTarget ? preferredTarget.id : ids[0];
    const sourceClusterIds = ids.filter((id) => id !== targetClusterId);
    const targetLabel = preferredTarget?.name || "Unnamed group";
    if (
      !window.confirm(
        `Merge ${ids.length} selected people into "${targetLabel}"?`
      )
    ) {
      return;
    }
    try {
      await mergePeople.mutateAsync({ targetClusterId, sourceClusterIds });
      setSelectedIds(new Set());
      setFeedback(`Merged ${ids.length} groups into "${targetLabel}".`);
    } catch (err) {
      setFeedback(err?.message || "Failed merging selected people.");
    }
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
    try {
      await deletePerson.mutateAsync(person.id);
      setSelectedIds((prev) => {
        if (!prev.has(person.id)) return prev;
        const next = new Set(prev);
        next.delete(person.id);
        return next;
      });
      setFeedback(`Removed "${label}" from People.`);
    } catch (err) {
      setFeedback(err?.message || "Failed removing person.");
    }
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
    try {
      const res = await bulkDeletePeople.mutateAsync(ids);
      setSelectedIds(new Set());
      setFeedback(
        `Removed ${res?.deleted_count ?? ids.length} face group(s) from People.`
      );
    } catch (err) {
      setFeedback(err?.message || "Failed removing selected people.");
    }
  };

  const handleRunRecluster = async (event) => {
    event.preventDefault();
    const presetObj =
      REGROUP_PRESETS.find((item) => item.id === selectedPreset) ||
      REGROUP_PRESETS[1];
    try {
      const summary = await reclusterPeople.mutateAsync({
        threshold: presetObj.threshold,
        resetAll: !keepNamed,
      });
      setSelectedIds(new Set());
      setShowReclusterModal(false);
      setFeedback(
        `Regrouped ${summary?.total_processed ?? 0} face(s) using ${
          presetObj.title
        } matching: ${summary?.assigned_existing ?? 0} matched existing, ${
          summary?.created_clusters ?? 0
        } new group(s).`
      );
    } catch (err) {
      setFeedback(err?.message || "Failed regrouping faces.");
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">People</h1>
          <p className="page-subtitle">
            Click a person to view their photos, or select multiple faces to
            filter together or merge.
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
            <button
              type="button"
              className="icon-circle-btn"
              disabled={isMutating}
              onClick={() => setSelectedIds(new Set())}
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
              <strong>{selectedIds.size}</strong> selected
            </span>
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
          </div>
        </div>
      )}

      {peopleQuery.isLoading && (
        <div className="empty-state-card">Loading detected people...</div>
      )}

      {peopleQuery.isError && (
        <div className="empty-state-card text-error">
          <h2>Could Not Load People</h2>
          <p>{peopleQuery.error?.message || "Unknown error"}</p>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => peopleQuery.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {!peopleQuery.isLoading && !peopleQuery.isError && people.length === 0 && (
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
              const displayName = person.name || "Add a name";
              return (
                <div
                  key={person.id}
                  className={`person-card ${
                    isSelected ? "person-card-selected" : ""
                  }`}
                >
                  <button
                    type="button"
                    className={`person-select-toggle ${
                      isSelected ? "person-select-toggle-checked" : ""
                    }`}
                    aria-label={isSelected ? `Deselect ${displayName}` : `Select ${displayName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(person.id);
                    }}
                  >
                    {isSelected && (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>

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

                  <div
                    className="person-avatar-wrap"
                    onClick={() => {
                      if (selectedIds.size > 0) {
                        toggleSelect(person.id);
                      } else {
                        onFilterPhotosByPeople([person]);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (selectedIds.size > 0) {
                          toggleSelect(person.id);
                        } else {
                          onFilterPhotosByPeople([person]);
                        }
                      }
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
                  </div>

                  <div
                    className="person-name"
                    title={displayName}
                    style={!person.name ? { color: "var(--accent)" } : undefined}
                  >
                    {displayName}
                  </div>
                  <div className="person-meta">
                    {person.photo_count}{" "}
                    {person.photo_count === 1 ? "photo" : "photos"}
                  </div>

                  <div className="person-card-actions">
                    <button
                      type="button"
                      className="secondary-btn person-mini-btn"
                      onClick={() => onFilterPhotosByPeople([person])}
                    >
                      View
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
                className="icon-circle-btn"
                onClick={() => setEditingPerson(null)}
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
                className="icon-circle-btn"
                onClick={() => setShowReclusterModal(false)}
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

            <form className="recluster-form" onSubmit={handleRunRecluster}>
              <p className="recluster-desc">
                Choose how strictly faces should match before being grouped as
                the same person:
              </p>

              <div
                className="preset-cards-list"
                role="radiogroup"
                aria-label="Matching sensitivity"
              >
                {REGROUP_PRESETS.map((preset) => {
                  const isActive = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={`preset-option-card ${
                        isActive ? "preset-option-card-active" : ""
                      }`}
                      onClick={() => setSelectedPreset(preset.id)}
                    >
                      <div className="preset-option-top">
                        <span className="preset-option-title">{preset.title}</span>
                        <span
                          className={`preset-option-badge ${
                            preset.id === "balanced"
                              ? "preset-option-badge-rec"
                              : ""
                          }`}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <div className="preset-option-desc">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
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
