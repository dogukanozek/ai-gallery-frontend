import axios from "axios";

/**
 * Resolve API base URL without coupling to a specific runtime (Vite or React Native).
 */
export function resolveEnvValue(key, fallback) {
  if (typeof import.meta !== "undefined" && import.meta.env?.[key] !== undefined) {
    return import.meta.env[key];
  }
  return fallback;
}

export function resolveApiBaseUrl(explicitBaseUrl) {
  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }
  return resolveEnvValue("VITE_API_BASE_URL", "http://localhost:8000");
}

export function createApiClient(baseURL = resolveApiBaseUrl()) {
  const timeout = Number(resolveEnvValue("VITE_API_TIMEOUT_MS", 15000));
  const client = axios.create({
    baseURL,
    timeout,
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
