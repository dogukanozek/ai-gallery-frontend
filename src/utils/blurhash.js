import { decode } from "blurhash";

const BLURHASH_CACHE = new Map();
const MAX_CACHE_SIZE = 1000;

/**
 * Decode a BlurHash string into a cached 32x32 PNG data URL for instant
 * perceptual placeholders while 300px WebP thumbnails stream over the network.
 */
export function decodeBlurHashToDataUrl(hash, width = 32, height = 32) {
  if (!hash || typeof hash !== "string" || hash.length < 6) {
    return null;
  }

  const cached = BLURHASH_CACHE.get(hash);
  if (cached) {
    return cached;
  }

  if (typeof document === "undefined") {
    return null;
  }

  try {
    const pixels = decode(hash, width, height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const imageData = ctx.createImageData(width, height);
    imageData.data.set(pixels);
    ctx.putImageData(imageData, 0, 0);
    const dataUrl = canvas.toDataURL("image/png");

    if (BLURHASH_CACHE.size >= MAX_CACHE_SIZE) {
      const oldestKey = BLURHASH_CACHE.keys().next().value;
      BLURHASH_CACHE.delete(oldestKey);
    }
    BLURHASH_CACHE.set(hash, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}
