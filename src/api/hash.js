/**
 * Check whether the current browser context supports Web Crypto SHA-256.
 * Note: browsers disable crypto.subtle on non-localhost plain HTTP (LAN) origins.
 */
export function isSubtleCryptoAvailable() {
  return Boolean(globalThis.crypto?.subtle?.digest);
}

/**
 * Compute lowercase hexadecimal SHA-256 digest of a File or Blob using Web Crypto API.
 * Returns null when crypto.subtle is unavailable so callers can gracefully fall back
 * to server-side deduplication over plain HTTP LAN access.
 */
export async function computeFileSha256(file) {
  if (!isSubtleCryptoAvailable()) {
    return null;
  }
  const buffer = await file.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}
