import { apiClient } from "./client";

/**
 * Fetch backend system health and service readiness status.
 */
export async function fetchHealthStatus(client = apiClient) {
  const response = await client.get("/api/health/");
  return response.data;
}
