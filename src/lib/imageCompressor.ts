const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_POST_COMPRESS_SIZE = 2 * 1024 * 1024; // 2MB

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  wasCompressed: boolean;
}

/**
 * Compresses an image file using the Canvas API.
 * PDFs and non-image files are returned as-is.
 * Images are resized to maxWidth and converted to JPEG at the given quality.
 */
export async function compressImage(
  file: File,
  maxWidth = 1200,
  quality = 0.7
): Promise<CompressionResult> {
  const originalSize = file.size;

  // Skip non-image files (PDFs, etc.)
  if (!IMAGE_TYPES.includes(file.type)) {
    return { file, originalSize, compressedSize: originalSize, wasCompressed: false };
  }

  // Skip small images (< 500KB)
  if (file.size < 500 * 1024) {
    return { file, originalSize, compressedSize: originalSize, wasCompressed: false };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;

    // Calculate new dimensions
    let newWidth = width;
    let newHeight = height;
    if (width > maxWidth) {
      newWidth = maxWidth;
      newHeight = Math.round((height * maxWidth) / width);
    }

    // Draw on canvas
    const canvas = new OffscreenCanvas(newWidth, newHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return { file, originalSize, compressedSize: originalSize, wasCompressed: false };
    }

    ctx.drawImage(bitmap, 0, 0, newWidth, newHeight);
    bitmap.close();

    // Convert to JPEG blob
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });

    // Build new filename with .jpg extension
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalSize,
      compressedSize: compressedFile.size,
      wasCompressed: true,
    };
  } catch {
    // Fallback: return original file if compression fails
    return { file, originalSize, compressedSize: originalSize, wasCompressed: false };
  }
}

/**
 * Compresses and validates file size.
 * Returns null and shows toast if file exceeds limit after compression.
 */
export async function compressAndValidate(
  file: File,
  maxWidth = 1200,
  quality = 0.7
): Promise<CompressionResult | null> {
  const result = await compressImage(file, maxWidth, quality);

  if (result.compressedSize > MAX_POST_COMPRESS_SIZE) {
    return null;
  }

  return result;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
