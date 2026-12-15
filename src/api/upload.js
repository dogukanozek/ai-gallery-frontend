import { apiClient, resolveEnvValue } from "./client";
import { computeFileSha256 } from "./hash";

const HASH_CHECK_BATCH_SIZE = Number(
  resolveEnvValue("VITE_HASH_CHECK_BATCH_SIZE", 200)
);
const DEFAULT_CONCURRENCY = Number(
  resolveEnvValue("VITE_UPLOAD_CONCURRENCY", 3)
);
const UPLOAD_TIMEOUT_MS = Number(
  resolveEnvValue("VITE_UPLOAD_TIMEOUT_MS", 120000)
);

/**
 * Check which SHA-256 hashes already exist on the server.
 */
export async function checkHashes(hashes, client = apiClient, signal = undefined) {
  const response = await client.post(
    "/api/gallery/check-hashes/",
    { hashes },
    { signal }
  );
  return response.data;
}

/**
 * Upload a single photo item ({ file, relativePath }) to POST /api/gallery/upload/.
 */
export async function uploadSinglePhoto(
  item,
  { client = apiClient, signal = undefined, onUploadProgress = undefined } = {}
) {
  const formData = new FormData();
  formData.append("files", item.file, item.file.name);
  formData.append("relative_paths", item.relativePath || item.file.name);

  const response = await client.post("/api/gallery/upload/", formData, {
    signal,
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress,
  });
  return response.data;
}

/**
 * Run the full import pipeline:
 * 1. Compute SHA-256 hashes client-side.
 * 2. Deduplicate against POST /api/gallery/check-hashes/.
 * 3. Upload remaining files via a concurrency-limited queue (max 3–4 parallel).
 */
export async function runImportQueue(
  items,
  {
    concurrency = DEFAULT_CONCURRENCY,
    client = apiClient,
    signal = undefined,
    onProgress = () => {},
  } = {}
) {
  const state = {
    phase: "hashing",
    total: items.length,
    hashed: 0,
    skipped: 0,
    uploaded: 0,
    failed: 0,
    inProgress: 0,
    logs: [],
  };

  const emit = (extra = {}) => {
    onProgress({
      ...state,
      logs: [...state.logs],
      ...extra,
    });
  };

  const pushLog = (entry) => {
    state.logs.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...entry,
    });
    if (state.logs.length > 50) {
      state.logs.length = 50;
    }
  };

  emit();

  // Step 1: Compute SHA-256 hashes client-side (bounded sequential/small-batch to keep UI responsive)
  const hashedItems = [];
  for (const item of items) {
    if (signal?.aborted) {
      state.phase = "cancelled";
      emit();
      return state;
    }
    try {
      const sha256 = await computeFileSha256(item.file);
      hashedItems.push({ ...item, sha256 });
    } catch (err) {
      state.failed += 1;
      pushLog({
        status: "failed",
        filename: item.relativePath || item.file.name,
        message: err?.message || "SHA-256 computation failed",
      });
    }
    state.hashed += 1;
    emit();
  }

  // Step 2: Check existing hashes in batches
  state.phase = "deduplicating";
  emit();

  const existingSet = new Set();
  for (let i = 0; i < hashedItems.length; i += HASH_CHECK_BATCH_SIZE) {
    if (signal?.aborted) {
      state.phase = "cancelled";
      emit();
      return state;
    }
    const batch = hashedItems.slice(i, i + HASH_CHECK_BATCH_SIZE);
    const result = await checkHashes(
      batch.map((b) => b.sha256),
      client,
      signal
    );
    for (const h of result.existing_hashes || []) {
      existingSet.add(h);
    }
  }

  // Filter out duplicates already stored on server (or duplicated within the selection itself)
  const seenInSelection = new Set();
  const toUpload = [];
  for (const item of hashedItems) {
    if (existingSet.has(item.sha256) || seenInSelection.has(item.sha256)) {
      state.skipped += 1;
      pushLog({
        status: "skipped",
        filename: item.relativePath || item.file.name,
        message: "Already in gallery (SHA-256 match)",
      });
    } else {
      seenInSelection.add(item.sha256);
      toUpload.push(item);
    }
  }
  emit();

  // Step 3: Concurrency-limited upload queue
  state.phase = "uploading";
  emit();

  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), toUpload.length || 1);

  const worker = async () => {
    while (cursor < toUpload.length) {
      if (signal?.aborted) return;
      const currentIndex = cursor;
      cursor += 1;
      const item = toUpload[currentIndex];

      state.inProgress += 1;
      emit();

      try {
        const result = await uploadSinglePhoto(item, { client, signal });
        const acceptedCount = result.accepted?.length || 0;
        const skippedCount = result.skipped?.length || 0;
        const errorCount = result.errors?.length || 0;

        if (acceptedCount > 0) {
          state.uploaded += acceptedCount;
          pushLog({
            status: "uploaded",
            filename: item.relativePath || item.file.name,
            message: "Uploaded & queued for EXIF/WebP processing",
          });
        } else if (skippedCount > 0) {
          state.skipped += skippedCount;
          pushLog({
            status: "skipped",
            filename: item.relativePath || item.file.name,
            message: "Skipped as duplicate on server",
          });
        } else if (errorCount > 0) {
          state.failed += errorCount;
          pushLog({
            status: "failed",
            filename: item.relativePath || item.file.name,
            message: result.errors[0]?.error || "Rejected by server",
          });
        }
      } catch (err) {
        if (signal?.aborted || err?.name === "CanceledError") {
          return;
        }
        state.failed += 1;
        pushLog({
          status: "failed",
          filename: item.relativePath || item.file.name,
          message: err?.message || "Upload failed",
        });
      } finally {
        state.inProgress = Math.max(0, state.inProgress - 1);
        emit();
      }
    }
  };

  if (toUpload.length > 0) {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  }

  state.phase = signal?.aborted ? "cancelled" : "completed";
  emit();
  return state;
}
