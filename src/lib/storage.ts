import { createClient } from "@/lib/supabase/client";

export const STUDENT_IMAGE_BUCKET = "student-images";

const PUBLIC_BUCKET_MARKER = `/storage/v1/object/public/${STUDENT_IMAGE_BUCKET}/`;

/**
 * Extracts the object path inside `student-images` from a Supabase public URL.
 * Returns null if the value is empty or does not point to this bucket.
 */
export function extractStoragePathFromUrl(
  imageUrl: string | null | undefined,
): string | null {
  if (!imageUrl) return null;
  const markerIndex = imageUrl.indexOf(PUBLIC_BUCKET_MARKER);
  if (markerIndex < 0) return null;

  const rawPath = imageUrl
    .slice(markerIndex + PUBLIC_BUCKET_MARKER.length)
    .split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

/**
 * Uploads a compressed student image Blob to Supabase Storage and returns its public URL.
 */
export async function uploadStudentImage(
  sid: number,
  blob: Blob,
): Promise<string> {
  const supabase = createClient();
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filePath = `${sid}-${uniqueSuffix}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(STUDENT_IMAGE_BUCKET)
    .upload(filePath, blob, {
      contentType: "image/jpeg",
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STUDENT_IMAGE_BUCKET).getPublicUrl(filePath);

  return publicUrl;
}

/**
 * Best-effort cleanup of a previous student image object in Supabase Storage.
 */
export async function deleteStudentImageByUrl(
  imageUrl: string | null | undefined,
): Promise<void> {
  const filePath = extractStoragePathFromUrl(imageUrl);
  if (!filePath) return;

  const supabase = createClient();
  await supabase.storage.from(STUDENT_IMAGE_BUCKET).remove([filePath]);
}
