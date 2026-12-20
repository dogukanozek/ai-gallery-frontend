import { apiClient, resolveApiBaseUrl } from "./client";

/**
 * Extract the opaque cursor token from a DRF cursor-paginated `next` URL.
 */
export function extractCursorFromUrl(nextUrl) {
  if (!nextUrl) return null;
  try {
    const parsed = new URL(nextUrl, "http://placeholder.local");
    return parsed.searchParams.get("cursor");
  } catch {
    return null;
  }
}

export function resolveMediaUrl(relativePath, baseUrl = resolveApiBaseUrl()) {
  if (!relativePath) return "";
  if (relativePath.startsWith("http://") || relativePath.startsWith("https://")) {
    return relativePath;
  }
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = relativePath.startsWith("/")
    ? relativePath
    : `/${relativePath}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function buildPhotoQueryParams({
  cursor = null,
  favorite = null,
  search = "",
  album = null,
  aiStatus = null,
  hasText = null,
  hasFaces = null,
  ocrQuery = "",
  semanticQuery = "",
  persons = [],
  dateFrom = "",
  dateTo = "",
  faceCount = null,
  minFaces = null,
  orientation = "",
  folder = "",
  camera = "",
  sort = "newest",
  pageSize = 60,
} = {}) {
  const params = { page_size: pageSize, sort };
  if (cursor) params.cursor = cursor;
  if (favorite === true) params.favorite = "true";
  if (favorite === false) params.favorite = "false";
  if (search && search.trim()) params.search = search.trim();
  if (album) params.album = album;
  if (aiStatus) params.ai_status = aiStatus;
  if (hasText === true) params.has_text = "true";
  if (hasText === false) params.has_text = "false";
  if (hasFaces === true) params.has_faces = "true";
  if (hasFaces === false) params.has_faces = "false";
  if (ocrQuery && ocrQuery.trim()) params.ocr_query = ocrQuery.trim();
  if (semanticQuery && semanticQuery.trim()) {
    params.semantic_query = semanticQuery.trim();
  }
  if (Array.isArray(persons) && persons.length > 0) {
    params.persons = persons.join(",");
  }
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  if (faceCount !== null && faceCount !== "" && !Number.isNaN(Number(faceCount))) {
    params.face_count = Number(faceCount);
  }
  if (minFaces !== null && minFaces !== "" && !Number.isNaN(Number(minFaces))) {
    params.min_faces = Number(minFaces);
  }
  if (orientation) params.orientation = orientation;
  if (folder) params.folder = folder;
  if (camera) params.camera = camera;
  return params;
}

export async function fetchPhotos(filters = {}, client = apiClient, signal = undefined) {
  const params = buildPhotoQueryParams(filters);
  const response = await client.get("/api/gallery/photos/", { params, signal });
  return {
    ...response.data,
    nextCursor: extractCursorFromUrl(response.data?.next),
  };
}

export async function togglePhotoFavorite(
  photoId,
  isFavorite,
  client = apiClient
) {
  const response = await client.patch(`/api/gallery/photos/${photoId}/`, {
    is_favorite: isFavorite,
  });
  return response.data;
}

export async function bulkFavoritePhotos(
  photoIds,
  isFavorite,
  client = apiClient
) {
  const response = await client.post("/api/gallery/photos/bulk-favorite/", {
    photo_ids: photoIds,
    is_favorite: isFavorite,
  });
  return response.data;
}

export async function bulkDeletePhotos(photoIds, client = apiClient) {
  const response = await client.post("/api/gallery/photos/bulk-delete/", {
    photo_ids: photoIds,
  });
  return response.data;
}


export async function reprocessPhotos(payload = {}, client = apiClient) {
  const response = await client.post("/api/gallery/photos/reprocess/", payload);
  return response.data;
}


export async function semanticSearchPhotos(
  { query, limit = 40, minSimilarity = 0.09 },
  client = apiClient
) {
  const response = await client.get("/api/gallery/photos/semantic-search/", {
    params: { q: query, limit, min_similarity: minSimilarity },
  });
  return response.data;
}

export async function hybridSearchPhotos(
  {
    query,
    deepVlm = false,
    limit = 30,
    favorite = null,
    album = null,
    hasText = null,
    hasFaces = null,
    persons = [],
    dateFrom = "",
    dateTo = "",
    folder = "",
  },
  client = apiClient,
  signal = undefined
) {
  const params = { q: query, limit, deep_vlm: deepVlm ? "true" : "false" };
  if (favorite !== null && favorite !== undefined) params.favorite = favorite ? "true" : "false";
  if (album) params.album = album;
  if (hasText !== null && hasText !== undefined) params.has_text = hasText ? "true" : "false";
  if (hasFaces !== null && hasFaces !== undefined) params.has_faces = hasFaces ? "true" : "false";
  if (persons && persons.length > 0) params.persons = persons.join(",");
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  if (folder) params.folder = folder;
  const response = await client.get("/api/gallery/photos/hybrid-search/", {
    params,
    signal,
  });
  return response.data;
}

export async function fetchHybridSearchSession(sessionId, client = apiClient, signal = undefined) {
  const response = await client.get(`/api/gallery/photos/hybrid-search/${sessionId}/`, {
    signal,
  });
  return response.data;
}

export async function fetchSimilarFrames(
  { threshold = 0.9 } = {},
  client = apiClient,
  signal = undefined
) {
  const response = await client.get("/api/gallery/photos/similar/", {
    params: { threshold },
    signal,
  });
  return response.data;
}


export async function fetchAIStatus(client = apiClient) {
  const response = await client.get("/api/gallery/ai-status/");
  return response.data;
}

export async function fetchLibraryScanStatus(client = apiClient) {
  const response = await client.get("/api/gallery/library/status/");
  return response.data;
}

export async function triggerLibraryScan(client = apiClient) {
  const response = await client.post("/api/gallery/library/scan/");
  return response.data;
}

export async function fetchFilterOptions(client = apiClient) {
  const response = await client.get("/api/gallery/filter-options/");
  return response.data;
}
