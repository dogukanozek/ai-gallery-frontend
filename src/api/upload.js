import { apiClient, resolvePositiveNumberEnv } from "./client";
import { computeFileSha256, isSubtleCryptoAvailable } from "./hash";

const HASH_CHECK_BATCH_SIZE = resolvePositiveNumberEnv(
  "VITE_HASH_CHECK_BATCH_SIZE",
  200,
  1
);
const DEFAULT_CONCURRENCY = resolvePositiveNumberEnv(
  "VITE_UPLOAD_CONCURRENCY",
  3,
  1
);
const DEFAULT_BATCH_SIZE = resolvePositiveNumberEnv(
  "VITE_UPLOAD_BATCH_SIZE",
  8,
  1
);
const DEFAULT_MAX_BATCH_BYTES =
  resolvePositiveNumberEnv("VITE_UPLOAD_MAX_BATCH_MB", 40, 1) * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = resolvePositiveNumberEnv(
  "VITE_UPLOAD_TIMEOUT_MS",
  120000,
  5000
);

function isAbortError(err, signal) {
  return Boolean(
    signal?.aborted ||
      err?.isCanceled ||
      err?.name === "CanceledError" ||
      err?.code === "ERR_CANCELED"
  );
}

/**
 * Append a Web File/Blob or a React Native { uri, name, type } descriptor to FormData.
 */
function appendUploadItem(formData, item) {
  const fileObj = item.file;
  const fallbackName = fileObj?.name || item.name || "photo.jpg";
  if (typeof Blob !== "undefined" && fileObj instanceof Blob) {
    formData.append("files", fileObj, fallbackName);
  } else {
    formData.append("files", fileObj);
  }
  formData.append("relative_paths", item.relativePath || fallbackName);
}

/**
 * Group files into mini-batches bounded by both file count and total payload size.
 */
export function buildUploadBatches(
  items,
  maxFiles = DEFAULT_BATCH_SIZE,
  maxBytes = DEFAULT_MAX_BATCH_BYTES
) {
  const safeMaxFiles = Math.max(1, maxFiles);
  const safeMaxBytes = Math.max(1024 * 1024, maxBytes);
  const batches = [];
  let current = [];
  let currentBytes = 0;

  for (const item of items) {
    const fileSize = Number(item.file?.size || 0);
    const exceedsCount = current.length >= safeMaxFiles;
    const exceedsBytes =
      current.length > 0 && currentBytes + fileSize > safeMaxBytes;

    if (exceedsCount || exceedsBytes) {
      batches.push(current);
      current = [];
      currentBytes = 0;
    }

    current.push(item);
    currentBytes += fileSize;
  }

  if (current.length > 0) {
    batches.push(current);
  }

  return batches;
}

export async function checkHashes(hashes, client = apiClient, signal = undefined) {
  const response = await client.post(
    "/api/gallery/check-hashes/",
    { hashes },
    { signal }
  );
  return response.data;
}

export async function uploadPhotoBatch(
  batchItems,
  { client = apiClient, signal = undefined, onUploadProgress = undefined } = {}
) {
  const formData = new FormData();
  for (const item of batchItems) {
    appendUploadItem(formData, item);
  }

  const response = await client.post("/api/gallery/upload/", formData, {
    signal,
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress,
  });
  return response.data;
}

/**
 * Run the full import pipeline:
 * 1. Compute SHA-256 hashes client-side (skipped gracefully on plain HTTP LAN origins).
 * 2. Deduplicate hashed items against POST /api/gallery/check-hashes/.
 * 3. Upload remaining files in size-and-count bounded mini-batches via a
 *    concurrency-limited queue.
 */
export async function runImportQueue(
  items,
  {
    concurrency = DEFAULT_CONCURRENCY,
    batchSize = DEFAULT_BATCH_SIZE,
    maxBatchBytes = DEFAULT_MAX_BATCH_BYTES,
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

  let lastEmitTs = 0;
  const emit = (force = false) => {
    const now = Date.now();
    if (!force && now - lastEmitTs < 100) return;
    lastEmitTs = now;
    onProgress({
      ...state,
      logs: [...state.logs],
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

  emit(true);

  const canClientHash = isSubtleCryptoAvailable();
  const hashedItems = [];
  const unhashedItems = [];

  if (canClientHash) {
    for (const item of items) {
      if (signal?.aborted) {
        state.phase = "cancelled";
        emit(true);
        return state;
      }
      try {
        const sha256 = item.sha256 || (await computeFileSha256(item.file));
        if (sha256) {
          hashedItems.push({ ...item, sha256 });
        } else {
          unhashedItems.push(item);
        }
      } catch (err) {
        state.failed += 1;
        pushLog({
          status: "failed",
          filename: item.relativePath || item.file?.name || "unknown",
          message: err?.message || "SHA-256 computation failed",
        });
      }
      state.hashed += 1;
      emit(false);
    }
  } else {
    unhashedItems.push(...items);
    state.hashed = items.length;
    pushLog({
      status: "skipped",
      filename: "Pre-upload check",
      message: "Non-HTTPS LAN context: deduplication will run on server.",
    });
  }

  // Step 2: Check existing hashes in batches
  state.phase = "deduplicating";
  emit(true);

  const existingSet = new Set();
  for (let i = 0; i < hashedItems.length; i += HASH_CHECK_BATCH_SIZE) {
    if (signal?.aborted) {
      state.phase = "cancelled";
      emit(true);
      return state;
    }
    const batch = hashedItems.slice(i, i + HASH_CHECK_BATCH_SIZE);
    try {
      const result = await checkHashes(
        batch.map((b) => b.sha256),
        client,
        signal
      );
      for (const h of result.existing_hashes || []) {
        existingSet.add(h);
      }
    } catch (err) {
      if (isAbortError(err, signal)) {
        state.phase = "cancelled";
        emit(true);
        return state;
      }
      state.phase = "failed";
      pushLog({
        status: "failed",
        filename: "Hash check",
        message: err?.message || "Failed checking existing hashes on server",
      });
      emit(true);
      return state;
    }
  }

  const seenInSelection = new Set();
  const toUpload = [...unhashedItems];
  for (const item of hashedItems) {
    if (existingSet.has(item.sha256) || seenInSelection.has(item.sha256)) {
      state.skipped += 1;
      pushLog({
        status: "skipped",
        filename: item.relativePath || item.file?.name || "unknown",
        message: "Already in gallery (SHA-256 match)",
      });
    } else {
      seenInSelection.add(item.sha256);
      toUpload.push(item);
    }
  }
  emit(true);

  // Step 3: Concurrency-limited mini-batch upload queue
  state.phase = "uploading";
  emit(true);

  const batches = buildUploadBatches(toUpload, batchSize, maxBatchBytes);
  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), batches.length || 1);

  const worker = async () => {
    while (cursor < batches.length) {
      if (signal?.aborted) return;
      const currentIndex = cursor;
      cursor += 1;
      const batch = batches[currentIndex];

      state.inProgress += batch.length;
      emit(false);

      try {
        const result = await uploadPhotoBatch(batch, { client, signal });

        for (const acceptedItem of result.accepted || []) {
          state.uploaded += 1;
          pushLog({
            status: "uploaded",
            filename: acceptedItem.relative_source_path || acceptedItem.filename,
            message: "Uploaded & queued for EXIF/WebP processing",
          });
        }
        for (const skippedItem of result.skipped || []) {
          state.skipped += 1;
          pushLog({
            status: "skipped",
            filename: skippedItem.relative_source_path || skippedItem.filename,
            message: "Skipped as duplicate on server",
          });
        }
        for (const errorItem of result.errors || []) {
          state.failed += 1;
          pushLog({
            status: "failed",
            filename: errorItem.relative_source_path || errorItem.filename,
            message: errorItem.error || "Rejected by server",
          });
        }
      } catch (err) {
        if (isAbortError(err, signal)) {
          return;
        }
        state.failed += batch.length;
        for (const item of batch) {
          pushLog({
            status: "failed",
            filename: item.relativePath || item.file?.name || "unknown",
            message: err?.message || "Batch upload failed",
          });
        }
      } finally {
        state.inProgress = Math.max(0, state.inProgress - batch.length);
        emit(false);
      }
    }
  };

  if (batches.length > 0) {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  }

  state.phase = signal?.aborted ? "cancelled" : "completed";
  emit(true);
  return state;
}
