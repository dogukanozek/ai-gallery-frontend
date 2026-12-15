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

export function isSupportedImageFile(file) {
  if (!file?.name) return false;
  const dotIndex = file.name.lastIndexOf(".");
  if (dotIndex === -1) return false;
  const ext = file.name.slice(dotIndex).toLowerCase();
  return SUPPORTED_IMAGE_EXTENSIONS.has(ext);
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
    const file = await readEntryFile(entry);
    if (!isSupportedImageFile(file)) return [];
    const relativePath = prefix ? `${prefix}/${file.name}` : file.name;
    return [{ file, relativePath }];
  }
  if (entry.isDirectory) {
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const entries = await readAllDirectoryEntries(entry.createReader());
    const nested = await Promise.all(
      entries.map((child) => traverseEntry(child, nextPrefix))
    );
    return nested.flat();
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
    const results = await Promise.all(entries.map((entry) => traverseEntry(entry)));
    return results.flat();
  }

  return collectFilesFromInput(dataTransfer?.files);
}
