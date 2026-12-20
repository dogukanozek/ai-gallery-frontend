export const SUPPORTED_IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".bmp",
  ".tif",
  ".tiff",
]);

export const SUPPORTED_IMAGE_ACCEPT = Array.from(SUPPORTED_IMAGE_EXTENSIONS).join(",");
export const MAX_CLIENT_FILE_BYTES = 150 * 1024 * 1024;

export function isSupportedImageFile(file) {
  if (!file?.name) return false;
  const dotIndex = file.name.lastIndexOf(".");
  if (dotIndex === -1) return false;
  const ext = file.name.slice(dotIndex).toLowerCase();
  if (!SUPPORTED_IMAGE_EXTENSIONS.has(ext)) return false;
  if (typeof file.size === "number" && (file.size <= 0 || file.size > MAX_CLIENT_FILE_BYTES)) {
    return false;
  }
  return true;
}

/**
 * Normalize a FileList from <input type="file"> or <input webkitdirectory>
 * into { file, relativePath } items filtered to supported image extensions.
 */
export function collectFilesFromInput(fileList) {
  const items = [];
  for (const file of Array.from(fileList || [])) {
    if (!isSupportedImageFile(file)) continue;
    const relativePath = file.webkitRelativePath || file.name;
    items.push({ file, relativePath });
  }
  return items;
}

function readAllDirectoryEntries(directoryReader) {
  return new Promise((resolve, reject) => {
    const allEntries = [];
    const readNextBatch = () => {
      directoryReader.readEntries((entries) => {
        if (!entries.length) {
          resolve(allEntries);
        } else {
          allEntries.push(...entries);
          readNextBatch();
        }
      }, reject);
    };
    readNextBatch();
  });
}

function readEntryFile(fileEntry) {
  return new Promise((resolve, reject) => {
    fileEntry.file(resolve, reject);
  });
}

async function traverseEntry(entry, prefix = "") {
  if (entry.isFile) {
    try {
      const file = await readEntryFile(entry);
      if (!isSupportedImageFile(file)) return [];
      const relativePath = prefix ? `${prefix}/${file.name}` : file.name;
      return [{ file, relativePath }];
    } catch {
      return [];
    }
  }
  if (entry.isDirectory) {
    try {
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      const entries = await readAllDirectoryEntries(entry.createReader());
      const settled = await Promise.allSettled(
        entries.map((child) => traverseEntry(child, nextPrefix))
      );
      return settled
        .filter((r) => r.status === "fulfilled")
        .flatMap((r) => r.value);
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Extract supported image files recursively from a drag-and-drop DataTransfer.
 */
export async function collectFilesFromDrop(dataTransfer) {
  const dtItems = Array.from(dataTransfer?.items || []);
  const entries = dtItems
    .map((item) => item.webkitGetAsEntry?.())
    .filter(Boolean);

  if (entries.length > 0) {
    const settled = await Promise.allSettled(entries.map((entry) => traverseEntry(entry)));
    return settled
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => r.value);
  }

  return collectFilesFromInput(dataTransfer?.files);
}
