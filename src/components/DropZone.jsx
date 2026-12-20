import { useRef, useState } from "react";
import {
  SUPPORTED_IMAGE_ACCEPT,
  collectFilesFromDrop,
  collectFilesFromInput,
} from "../api/files";

export function DropZone({ disabled, onFilesSelected, onError }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!disabled && !isScanning) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isScanning) return;

    setIsScanning(true);
    try {
      const items = await collectFilesFromDrop(event.dataTransfer);
      onFilesSelected(items);
    } catch (err) {
      onError?.(err?.message || "Failed reading dropped files or folders.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleInputChange = (event) => {
    const items = collectFilesFromInput(event.target.files);
    event.target.value = "";
    onFilesSelected(items);
  };

  return (
    <div
      className={`dropzone ${isDragging ? "dropzone-active" : ""} ${
        disabled ? "dropzone-disabled" : ""
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="dropzone-content">
        <div className="dropzone-title">
          {isScanning
            ? "Scanning dropped folders..."
            : "Drag and drop photos or entire folders here"}
        </div>
        <p className="dropzone-subtitle">
          Supports JPG, PNG, WebP, GIF, BMP, and TIFF (up to 150 MB per file).
          Duplicate files are automatically skipped via SHA-256.
        </p>

        <div className="dropzone-actions">
          <button
            type="button"
            className="primary-btn"
            disabled={disabled || isScanning}
            onClick={() => fileInputRef.current?.click()}
          >
            Select Photos
          </button>
          <button
            type="button"
            className="secondary-btn"
            disabled={disabled || isScanning}
            onClick={() => folderInputRef.current?.click()}
          >
            Select Folder
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={SUPPORTED_IMAGE_ACCEPT}
        className="hidden-input"
        onChange={handleInputChange}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        directory=""
        className="hidden-input"
        onChange={handleInputChange}
      />
    </div>
  );
}
