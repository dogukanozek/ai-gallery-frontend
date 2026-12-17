import { apiClient } from "./client";
import { extractCursorFromUrl } from "./photos";

export async function fetchPeople(
  { cursor = null, pageSize = 60 } = {},
  client = apiClient
) {
  const params = { page_size: pageSize };
  if (cursor) params.cursor = cursor;
  const response = await client.get("/api/gallery/people/", { params });
  return {
    ...response.data,
    nextCursor: extractCursorFromUrl(response.data?.next),
  };
}

export async function renamePerson(clusterId, name, client = apiClient) {
  const response = await client.patch(`/api/gallery/people/${clusterId}/`, {
    name,
  });
  return response.data;
}

export async function mergePeople(
  targetClusterId,
  sourceClusterIds,
  client = apiClient
) {
  const response = await client.post("/api/gallery/people/merge/", {
    target_cluster_id: targetClusterId,
    source_cluster_ids: sourceClusterIds,
  });
  return response.data;
}


export async function reclusterPeople(
  { threshold = undefined, resetAll = false } = {},
  client = apiClient
) {
  const payload = { reset_all: resetAll };
  if (threshold !== undefined) {
    payload.threshold = threshold;
  }
  const response = await client.post("/api/gallery/people/recluster/", payload);
  return response.data;
}

export async function deletePerson(clusterId, client = apiClient) {
  await client.delete(`/api/gallery/people/${clusterId}/`);
}

export async function bulkDeletePeople(clusterIds, client = apiClient) {
  const response = await client.post("/api/gallery/people/bulk-delete/", {
    cluster_ids: clusterIds,
  });
  return response.data;
}
