import axios from "axios";

/**
 * Resolve API base URL without coupling to a specific runtime (Vite or React Native).
 */
export function resolveApiBaseUrl(explicitBaseUrl) {
  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }
  if (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return "http://localhost:8000";
}

export function createApiClient(baseURL = resolveApiBaseUrl()) {
  const client = axios.create({
    baseURL,
    timeout: 15000,
    headers: {
      Accept: "application/json",
    },
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const message =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        "Network request failed";
      const normalized = new Error(message);
      normalized.status = error.response?.status ?? null;
      normalized.data = error.response?.data ?? null;
      return Promise.reject(normalized);
    }
  );

  return client;
}

export const apiClient = createApiClient();
