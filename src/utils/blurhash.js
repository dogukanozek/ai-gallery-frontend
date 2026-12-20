import { decode } from "blurhash";

const BLURHASH_CACHE = new Map();
const MAX_CACHE_SIZE = 1000;
let sharedCanvas = null;

function getSharedCanvas(width, height) {
  if (typeof document === "undefined") return null;
  if (!sharedCanvas) {
    sharedCanvas = document.createElement("canvas");
  }
  if (sharedCanvas.width !== width) sharedCanvas.width = width;
  if (sharedCanvas.height !== height) sharedCanvas.height = height;
  return sharedCanvas;
}

/**
 * Decode a BlurHash string into an LRU-cached PNG data URL using a single reused canvas.
 */
export function decodeBlurHashToDataUrl(hash, width = 32, height = 32) {
  if (!hash || typeof hash !== "string" || hash.length < 6) {
    return null;
  }

  const cacheKey = `${hash}:${width}x${height}`;
  const cached = BLURHASH_CACHE.get(cacheKey);
  if (cached) {
    // Refresh recency for true LRU eviction
    BLURHASH_CACHE.delete(cacheKey);
    BLURHASH_CACHE.set(cacheKey, cached);
    return cached;
  }

  const canvas = getSharedCanvas(width, height);
  if (!canvas) return null;

  try {
    const pixels = decode(hash, width, height);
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
    BLURHASH_CACHE.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}
