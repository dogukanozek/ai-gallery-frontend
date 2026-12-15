import { apiClient } from "./client";
import { extractCursorFromUrl } from "./photos";

export async function fetchAlbums(
  { cursor = null, pageSize = 40 } = {},
  client = apiClient
) {
  const params = { page_size: pageSize };
  if (cursor) params.cursor = cursor;
  const response = await client.get("/api/gallery/albums/", { params });
  return {
    ...response.data,
    nextCursor: extractCursorFromUrl(response.data?.next),
  };
}

export async function createAlbum(
  { title, photoIds = [] },
  client = apiClient
) {
  const response = await client.post("/api/gallery/albums/", {
    title,
    photo_ids: photoIds,
  });
  return response.data;
}

export async function updateAlbum(albumId, payload, client = apiClient) {
  const response = await client.patch(`/api/gallery/albums/${albumId}/`, payload);
  return response.data;
}

export async function deleteAlbum(albumId, client = apiClient) {
  await client.delete(`/api/gallery/albums/${albumId}/`);
  return { id: albumId };
}

export async function updateAlbumPhotos(
  albumId,
  photoIds,
  action = "add",
  client = apiClient
) {
  const response = await client.post(`/api/gallery/albums/${albumId}/photos/`, {
    photo_ids: photoIds,
    action,
  });
  return response.data;
}
