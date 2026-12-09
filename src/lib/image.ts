/**
 * Maximum allowed uploaded image file size (800 KiB = 819,200 bytes),
 * matching `file_size_limit` on the `student-images` Supabase Storage bucket.
 */
export const MAX_IMAGE_FILE_BYTES = 800 * 1024;

/**
 * Target upper bound used during compression so output stays below both
 * 800 KB (800,000 bytes) and 800 KiB (819,200 bytes).
 */
const COMPRESSION_TARGET_BYTES = 800 * 1000;

const DIMENSION_STEPS = [1200, 960, 720, 540, 400, 280] as const;
const QUALITY_STEPS = [0.86, 0.76, 0.66, 0.54, 0.42, 0.32] as const;

export interface CompressedImageBlobResult {
  blob: Blob;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

/**
 * Formats a byte count into a human-readable KB / MB label.
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Normalizes stored image column value (Storage public URL or legacy data URI)
 * into a browser-renderable img src.
 */
export function normalizeStudentImageSrc(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  return `data:image/jpeg;base64,${trimmed}`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        reject(new Error("ไม่สามารถอ่านขนาดของรูปภาพนี้ได้"));
        return;
      }
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          "ไม่สามารถเปิดไฟล์รูปภาพนี้ได้ กรุณาเลือกไฟล์ JPG, PNG หรือ WebP",
        ),
      );
    };

    img.src = objectUrl;
  });
}

function renderJpegBlob(
  img: HTMLImageElement,
  width: number,
  height: number,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพผ่าน Canvas"));
      return;
    }

    // Paint a white backdrop so transparent PNG/WebP images convert cleanly to JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("ไม่สามารถสร้างไฟล์รูปภาพที่บีบอัดแล้วได้"));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Resizes and compresses an uploaded image file into a JPEG Blob whose size
 * never exceeds 800 KB before uploading to Supabase Storage.
 */
export async function compressImageToBlob(
  file: File,
  maxBytes: number = COMPRESSION_TARGET_BYTES,
): Promise<CompressedImageBlobResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("กรุณาเลือกไฟล์รูปภาพเท่านั้น (เช่น JPG, PNG, WebP)");
  }

  const effectiveLimit = Math.min(maxBytes, MAX_IMAGE_FILE_BYTES);
  const img = await loadImageFromFile(file);
  const { naturalWidth, naturalHeight } = img;

  for (const maxDimension of DIMENSION_STEPS) {
    const scale = Math.min(
      1,
      maxDimension / Math.max(naturalWidth, naturalHeight),
    );
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    for (const quality of QUALITY_STEPS) {
      const blob = await renderJpegBlob(img, targetWidth, targetHeight, quality);

      if (blob.size <= effectiveLimit) {
        return {
          blob,
          originalBytes: file.size,
          compressedBytes: blob.size,
          width: targetWidth,
          height: targetHeight,
        };
      }
    }
  }

  throw new Error(
    "ไม่สามารถลดขนาดรูปภาพให้ไม่เกิน 800 KB ได้ กรุณาเลือกรูปที่มีขนาดเล็กลง",
  );
}
