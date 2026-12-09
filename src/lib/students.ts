import { MAX_IMAGE_FILE_BYTES } from "@/lib/image";
import {
  deleteStudentImageByUrl,
  uploadStudentImage,
} from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import type { Student } from "@/types/database";

export interface StudentInput {
  sid: string;
  sname: string;
  phone: string;
  image: string | null;
  pendingImageBlob: Blob | null;
}

export interface NormalizedStudentInput {
  sid: number;
  sname: string;
  phone: string | null;
  image: string | null;
  pendingImageBlob: Blob | null;
}

export interface StudentValidationErrors {
  sid?: string;
  sname?: string;
  phone?: string;
  image?: string;
}

const STUDENT_COLUMNS = "sid, sname, phone, image, created_at";

function formatSupabaseError(
  error: { code?: string; message: string },
  sid?: number,
): string {
  if (error.code === "23505") {
    return sid !== undefined
      ? `รหัสนักศึกษา ${sid} มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`
      : "รหัสนักศึกษานี้มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น";
  }
  if (error.code === "23514") {
    return "รหัสนักศึกษาต้องเป็นตัวเลข 11 หลัก (10000000000–99999999999)";
  }
  return error.message;
}

/**
 * Validates and normalizes form values before uploading or saving to Supabase.
 */
export function validateStudentInput(input: StudentInput): {
  errors: StudentValidationErrors;
  normalized: NormalizedStudentInput | null;
} {
  const errors: StudentValidationErrors = {};
  const trimmedSid = input.sid.trim();
  const trimmedName = input.sname.trim();
  const trimmedPhone = input.phone.trim();
  const normalizedImage = input.image?.trim() ? input.image.trim() : null;

  if (!trimmedSid) {
    errors.sid = "กรุณากรอกรหัสนักศึกษา 11 หลัก (เช่น 69319010001)";
  } else if (!/^[1-9]\d{10}$/.test(trimmedSid)) {
    errors.sid =
      "รหัสนักศึกษาต้องเป็นตัวเลข 11 หลัก และไม่ขึ้นต้นด้วย 0 (เช่น 69319010001)";
  }

  if (!trimmedName) {
    errors.sname = "กรุณากรอกชื่อ-นามสกุลนักเรียน";
  } else if (trimmedName.length > 150) {
    errors.sname = "ชื่อ-นามสกุลต้องมีความยาวไม่เกิน 150 ตัวอักษร";
  }

  if (trimmedPhone) {
    const digitsOnly = trimmedPhone.replace(/[\s-]/g, "");
    if (!/^\+?\d{9,15}$/.test(digitsOnly)) {
      errors.phone =
        "กรุณากรอกเบอร์โทรศัพท์เป็นตัวเลข 9–15 หลัก (เช่น 0800581949)";
    }
  }

  if (
    input.pendingImageBlob &&
    input.pendingImageBlob.size > MAX_IMAGE_FILE_BYTES
  ) {
    errors.image = "ขนาดรูปภาพเกิน 800 KB กรุณาเลือกรูปใหม่อีกครั้ง";
  }

  if (errors.sid || errors.sname || errors.phone || errors.image) {
    return { errors, normalized: null };
  }

  return {
    errors,
    normalized: {
      sid: Number(trimmedSid),
      sname: trimmedName,
      phone: trimmedPhone ? trimmedPhone : null,
      image: normalizedImage,
      pendingImageBlob: input.pendingImageBlob,
    },
  };
}

/**
 * Formats an ISO timestamp string for display in Thai locale.
 */
export function formatThaiDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/**
 * Fetches all rows from public.student ordered by sid ascending.
 */
export async function fetchStudents(): Promise<Student[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("student")
    .select(STUDENT_COLUMNS)
    .order("sid", { ascending: true });

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  return data ?? [];
}

/**
 * Saves a new or updated student record, uploading/cleaning up Storage files atomically.
 */
export async function saveStudentWithImage(
  input: NormalizedStudentInput,
  existingStudent: Student | null,
): Promise<Student> {
  const supabase = createClient();
  let uploadedUrl: string | null = null;

  if (input.pendingImageBlob) {
    uploadedUrl = await uploadStudentImage(input.sid, input.pendingImageBlob);
  }

  const finalImageUrl = uploadedUrl ?? input.image;

  try {
    if (existingStudent) {
      const { data, error } = await supabase
        .from("student")
        .update({
          sid: input.sid,
          sname: input.sname,
          phone: input.phone,
          image: finalImageUrl,
        })
        .eq("sid", existingStudent.sid)
        .select(STUDENT_COLUMNS)
        .single();

      if (error) {
        throw new Error(formatSupabaseError(error, input.sid));
      }

      if (
        existingStudent.image &&
        existingStudent.image !== finalImageUrl
      ) {
        await deleteStudentImageByUrl(existingStudent.image);
      }

      return data;
    }

    const { data, error } = await supabase
      .from("student")
      .insert({
        sid: input.sid,
        sname: input.sname,
        phone: input.phone,
        image: finalImageUrl,
      })
      .select(STUDENT_COLUMNS)
      .single();

    if (error) {
      throw new Error(formatSupabaseError(error, input.sid));
    }

    return data;
  } catch (error) {
    if (uploadedUrl) {
      await deleteStudentImageByUrl(uploadedUrl);
    }
    throw error;
  }
}

/**
 * Deletes a student record and cleans up its image from Supabase Storage.
 */
export async function deleteStudentWithImage(student: Student): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("student")
    .delete()
    .eq("sid", student.sid);

  if (error) {
    throw new Error(formatSupabaseError(error, student.sid));
  }

  if (student.image) {
    await deleteStudentImageByUrl(student.image);
  }
}
