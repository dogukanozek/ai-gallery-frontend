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

export function resolvePositiveNumberEnv(key, fallback, min = 1) {
  const raw = resolveEnvValue(key, fallback);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min) {
    return fallback;
  }
  return parsed;
}

export function resolveApiBaseUrl(explicitBaseUrl) {
  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }
  return resolveEnvValue("VITE_API_BASE_URL", "http://localhost:8000");
}

export function createApiClient(baseURL = resolveApiBaseUrl()) {
  const timeout = resolvePositiveNumberEnv("VITE_API_TIMEOUT_MS", 15000, 1000);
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
      const isCanceled = axios.isCancel(error) || error?.code === "ERR_CANCELED";
      const message =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        "Network request failed";
      const normalized = new Error(message);
      normalized.name = error?.name || (isCanceled ? "CanceledError" : "Error");
      normalized.code = error?.code ?? null;
      normalized.isCanceled = isCanceled;
      normalized.status = error.response?.status ?? null;
      normalized.data = error.response?.data ?? null;
      return Promise.reject(normalized);
    }
  );

  return client;
}

export const apiClient = createApiClient();
