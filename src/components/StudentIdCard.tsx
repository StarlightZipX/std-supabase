"use client";

import Image from "next/image";
import { normalizeStudentImageSrc } from "@/lib/image";
import type { Student } from "@/types/database";

interface StudentIdCardProps {
  student: Student;
  showCutBorder?: boolean;
}

/**
 * Landscape CR80 ATM-sized (85.6mm x 53.98mm) Student ID Card for
 * Rayong Technical College (Style 2: clean white top/body with royal-blue footer).
 */
export function StudentIdCard({
  student,
  showCutBorder = false,
}: StudentIdCardProps) {
  const imageSrc = normalizeStudentImageSrc(student.image);

  return (
    <div
      className={`atm-id-card relative flex flex-col overflow-hidden bg-white text-slate-900 select-none ${
        showCutBorder
          ? "rounded-[3.18mm] border border-dashed border-slate-400"
          : "rounded-[3.18mm] border border-blue-200"
      }`}
      style={{
        width: "85.6mm",
        height: "53.98mm",
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      {/* Subtle circular watermark */}
      <svg
        className="pointer-events-none absolute -right-[6mm] -bottom-[6mm] h-[34mm] w-[34mm] text-blue-50"
        viewBox="0 0 100 100"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="46" />
      </svg>

      {/* Card Header (White with Royal Blue accent border) */}
      <div className="relative z-10 flex items-center justify-between gap-[2mm] border-b-[0.55mm] border-[#1d4ed8] bg-white px-[3.5mm] py-[2mm] text-[#0f2b6d]">
        <div className="flex min-w-0 items-center gap-[2mm]">
          <div className="flex h-[6.8mm] w-[6.8mm] shrink-0 items-center justify-center rounded-[1.6mm] border border-blue-200 bg-blue-50 text-[#1e40af]">
            <svg
              className="h-[4.2mm] w-[4.2mm]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[3.3mm] font-bold leading-tight tracking-wide text-[#0f2b6d]">
              วิทยาลัยเทคนิคระยอง
            </div>
            <div className="text-[2.15mm] font-medium leading-tight text-blue-600">
              บัตรประจำตัวนักเรียน · Student ID Card
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#1e40af] px-[2.2mm] py-[0.65mm] text-[2mm] font-semibold tracking-wider text-white">
          STUDENT
        </span>
      </div>

      {/* Card Body */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center gap-[3.2mm] px-[3.5mm] py-[2mm]">
        {/* Portrait Photo */}
        <div className="shrink-0">
          <div className="relative flex h-[26.5mm] w-[20.5mm] items-center justify-center overflow-hidden rounded-[2mm] border-[0.45mm] border-[#1d4ed8]/30 bg-blue-50">
            {imageSrc ? (
              <Image
                src={imageSrc}
                alt={student.sname ?? String(student.sid)}
                fill
                unoptimized
                loading="eager"
                className="object-cover"
              />
            ) : (
              <svg
                className="h-full w-full"
                viewBox="0 0 64 76"
                fill="none"
                aria-label="ไม่มีรูปภาพนักเรียน"
              >
                <rect width="64" height="76" fill="#eff6ff" />
                <circle cx="32" cy="25" r="12" fill="#93c5fd" />
                <path
                  d="M12 66c0-11 9-18 20-18s20 7 20 18"
                  fill="#1e40af"
                />
                <path d="M25 48l7 8 7-8" fill="#ffffff" />
              </svg>
            )}
          </div>
        </div>

        {/* Student Details */}
        <div className="min-w-0 flex-1 space-y-[1.4mm]">
          <div>
            <div className="text-[2.15mm] font-semibold leading-tight text-blue-700">
              รหัสนักเรียน
            </div>
            <div className="font-mono text-[3.35mm] font-bold leading-tight tracking-wider text-[#0f2b6d]">
              {student.sid}
            </div>
          </div>

          <div className="border-t border-blue-100 pt-[1.2mm]">
            <div className="text-[2.15mm] font-semibold leading-tight text-blue-700">
              ชื่อ-สกุล
            </div>
            <div className="truncate text-[3.15mm] font-bold leading-tight text-slate-900">
              {student.sname || "(ไม่ระบุชื่อ)"}
            </div>
          </div>

          <div className="flex items-end justify-between gap-[1.5mm] border-t border-blue-100 pt-[1.2mm]">
            <div className="min-w-0">
              <div className="text-[2.15mm] font-semibold leading-tight text-blue-700">
                เบอร์โทร
              </div>
              <div className="font-mono text-[2.85mm] font-semibold leading-tight text-slate-800">
                {student.phone || "-"}
              </div>
            </div>
            <span className="shrink-0 rounded-[1.2mm] border border-blue-100 bg-blue-50 px-[1.6mm] py-[0.55mm] text-[1.95mm] font-semibold text-blue-800">
              Rayong Tech
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer (Royal Blue Gradient Band) */}
      <div className="relative z-10 flex items-center justify-between bg-gradient-to-r from-[#0f2b6d] via-[#1e40af] to-[#2563eb] px-[3.5mm] py-[1.4mm] text-[2.1mm] text-white">
        <span className="font-medium">วิทยาลัยเทคนิคระยอง</span>
        <span className="font-mono text-blue-100">ID: {student.sid}</span>
      </div>
    </div>
  );
}
