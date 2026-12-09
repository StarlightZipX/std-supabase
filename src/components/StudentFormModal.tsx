"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  Hash,
  ImagePlus,
  Loader2,
  Phone,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import {
  compressImageToBlob,
  formatBytes,
  normalizeStudentImageSrc,
  type CompressedImageBlobResult,
} from "@/lib/image";
import {
  validateStudentInput,
  type NormalizedStudentInput,
  type StudentValidationErrors,
} from "@/lib/students";
import type { Student } from "@/types/database";

interface StudentFormModalProps {
  student: Student | null;
  submitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (values: NormalizedStudentInput) => Promise<void>;
}

/**
 * Modal dialog for creating a new student or editing an existing student record.
 */
export function StudentFormModal({
  student,
  submitting,
  serverError,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const isEditing = student !== null;
  const [sid, setSid] = useState(student ? String(student.sid) : "");
  const [sname, setSname] = useState(student?.sname ?? "");
  const [phone, setPhone] = useState(student?.phone ?? "");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    student?.image ?? null,
  );
  const [pendingImageBlob, setPendingImageBlob] = useState<Blob | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] =
    useState<CompressedImageBlobResult | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<StudentValidationErrors>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewSrc = normalizeStudentImageSrc(
    previewObjectUrl ?? existingImageUrl,
  );

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting && !compressing) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [compressing, onClose, submitting]);

  async function processSelectedFile(file: File) {
    setCompressing(true);
    setFieldErrors((prev) => ({ ...prev, image: undefined }));
    try {
      const result = await compressImageToBlob(file);
      const nextPreviewUrl = URL.createObjectURL(result.blob);
      setPendingImageBlob(result.blob);
      setPreviewObjectUrl(nextPreviewUrl);
      setCompressionInfo(result);
    } catch (error) {
      setFieldErrors((prev) => ({
        ...prev,
        image:
          error instanceof Error
            ? error.message
            : "ไม่สามารถลดขนาดรูปภาพได้ กรุณาลองใหม่อีกครั้ง",
      }));
    } finally {
      setCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (submitting || compressing) return;
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  }

  function handleRemoveImage() {
    setExistingImageUrl(null);
    setPendingImageBlob(null);
    setPreviewObjectUrl(null);
    setCompressionInfo(null);
    setFieldErrors((prev) => ({ ...prev, image: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (compressing) return;

    const { errors, normalized } = validateStudentInput({
      sid,
      sname,
      phone,
      image: existingImageUrl,
      pendingImageBlob,
    });
    if (!normalized) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    await onSubmit(normalized);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onClick={() => {
        if (!submitting && !compressing) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="student-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {isEditing
                ? `แก้ไขข้อมูลนักเรียน ${student.sid}`
                : "เพิ่มนักเรียนใหม่"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? "แก้ไขรหัสนักศึกษา 11 หลัก ชื่อ-นามสกุล เบอร์โทร หรือรูปภาพ"
                : "กรอกรหัสนักศึกษาตัวเลข 11 หลัก เช่น 69319010001"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || compressing}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 px-6 py-5" noValidate>
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {serverError}
            </div>
          )}

          {/* Photo upload & auto-compression to Supabase Storage */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="student-image-input"
                className="block text-sm font-medium text-slate-700"
              >
                รูปภาพนักเรียน{" "}
                <span className="text-xs font-normal text-slate-400">
                  (อัปโหลดขึ้น Storage ≤ 800 KB)
                </span>
              </label>
            </div>

            <input
              ref={fileInputRef}
              id="student-image-input"
              type="file"
              accept="image/*"
              disabled={submitting || compressing}
              onChange={handleFileChange}
              className="sr-only"
            />

            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!submitting && !compressing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border border-dashed p-3.5 transition-colors ${
                fieldErrors.image
                  ? "border-red-300 bg-red-50/40"
                  : isDragging
                    ? "border-emerald-500 bg-emerald-50/60"
                    : "border-slate-300 bg-slate-50/60"
              }`}
            >
              {previewSrc ? (
                <div className="flex items-center gap-3.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <Image
                      src={previewSrc}
                      alt="ตัวอย่างรูปภาพนักเรียน"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    {compressing && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    {compressionInfo ? (
                      <div className="space-y-0.5 text-xs">
                        <p className="font-medium text-emerald-700">
                          พร้อมอัปโหลด · {formatBytes(compressionInfo.compressedBytes)}
                        </p>
                        <p className="text-slate-500">
                          ลดจาก {formatBytes(compressionInfo.originalBytes)} (
                          {compressionInfo.width}×{compressionInfo.height}px)
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0.5 text-xs">
                        <p className="font-medium text-slate-700">
                          รูปภาพปัจจุบัน
                        </p>
                        <p className="text-slate-500">
                          จัดเก็บบน Supabase Storage
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={submitting || compressing}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        เปลี่ยนรูป
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        disabled={submitting || compressing}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        ลบรูป
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting || compressing}
                  className="flex w-full flex-col items-center justify-center gap-1.5 py-3 text-center disabled:opacity-50"
                >
                  {compressing ? (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
                      <span className="text-xs font-medium text-slate-700">
                        กำลังลดขนาดรูปให้ไม่เกิน 800 KB...
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs ring-1 ring-slate-200">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-medium text-slate-700">
                        คลิกเพื่อเลือกรูป หรือลากไฟล์มาวางที่นี่
                      </span>
                      <span className="text-[11px] text-slate-400">
                        รองรับ JPG, PNG, WebP (ลดขนาด ≤ 800 KB แล้วเก็บใน Storage)
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>

            {fieldErrors.image && (
              <p className="mt-1.5 text-xs text-red-600">{fieldErrors.image}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="student-sid"
                className="block text-sm font-medium text-slate-700"
              >
                รหัสนักศึกษา (11 หลัก) <span className="text-red-500">*</span>
              </label>
              <span
                className={`font-mono text-xs ${
                  sid.length === 11 ? "text-emerald-600" : "text-slate-400"
                }`}
              >
                {sid.length}/11 หลัก
              </span>
            </div>
            <div className="relative">
              <Hash className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="student-sid"
                name="sid"
                type="text"
                inputMode="numeric"
                maxLength={11}
                autoFocus={!isEditing}
                required
                value={sid}
                disabled={submitting}
                onChange={(event) => {
                  const digits = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 11);
                  setSid(digits);
                  if (fieldErrors.sid) {
                    setFieldErrors((prev) => ({ ...prev, sid: undefined }));
                  }
                }}
                placeholder="เช่น 69319010001"
                className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  fieldErrors.sid
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                    : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
            </div>
            {fieldErrors.sid && (
              <p className="mt-1.5 text-xs text-red-600">{fieldErrors.sid}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="student-sname"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              ชื่อ-นามสกุล <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="student-sname"
                name="sname"
                type="text"
                autoFocus={isEditing}
                required
                value={sname}
                disabled={submitting}
                onChange={(event) => {
                  setSname(event.target.value);
                  if (fieldErrors.sname) {
                    setFieldErrors((prev) => ({ ...prev, sname: undefined }));
                  }
                }}
                placeholder="เช่น นายศิวัช รอสวัสดิ์"
                className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  fieldErrors.sname
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                    : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
            </div>
            {fieldErrors.sname && (
              <p className="mt-1.5 text-xs text-red-600">{fieldErrors.sname}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="student-phone"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              เบอร์โทรศัพท์{" "}
              <span className="text-xs font-normal text-slate-400">
                (ไม่บังคับ)
              </span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="student-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                disabled={submitting}
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                placeholder="เช่น 0800581949"
                className={`w-full rounded-xl border bg-white py-2.5 pr-3.5 pl-10 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  fieldErrors.phone
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                    : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
            </div>
            {fieldErrors.phone && (
              <p className="mt-1.5 text-xs text-red-600">{fieldErrors.phone}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || compressing}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "บันทึกการแก้ไข" : "เพิ่มนักเรียน"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
