"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AlertTriangle, Loader2, User, X } from "lucide-react";
import { normalizeStudentImageSrc } from "@/lib/image";
import type { Student } from "@/types/database";

interface DeleteConfirmModalProps {
  student: Student;
  deleting: boolean;
  serverError: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

/**
 * Confirmation modal before permanently deleting a student row.
 */
export function DeleteConfirmModal({
  student,
  deleting,
  serverError,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const imageSrc = normalizeStudentImageSrc(student.image);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleting, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => {
        if (!deleting) onClose();
      }}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                ยืนยันการลบข้อมูลนักเรียน
              </h2>
              <p className="text-xs text-slate-500">
                การลบจะนำข้อมูลออกจากฐานข้อมูลทันทีและไม่สามารถกู้คืนได้
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 pb-6">
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {serverError}
            </div>
          )}

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-400">
              {imageSrc ? (
                <Image
                  src={imageSrc}
                  alt={student.sname ?? String(student.sid)}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <User className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>รหัสนักศึกษา (SID)</span>
                <span className="font-mono font-semibold text-slate-700">
                  {student.sid}
                </span>
              </div>
              <div className="mt-1 truncate font-medium text-slate-900">
                {student.sname || "(ไม่ระบุชื่อ)"}
              </div>
              <div className="mt-0.5 font-mono text-xs text-slate-600">
                เบอร์โทร: {student.phone || "-"}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              ลบข้อมูล
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
