/**
 * Compute lowercase hexadecimal SHA-256 digest of a File or Blob using Web Crypto API.
 */
export async function computeFileSha256(file) {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Web Crypto API (crypto.subtle) is unavailable in this browser context."
    );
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
