"use client";

import { useEffect } from "react";
import { CreditCard, FileText, Printer, X } from "lucide-react";
import { StudentIdCard } from "@/components/StudentIdCard";
import type { Student } from "@/types/database";

export type CardPrintMode = "cr80" | "a4";

interface StudentCardPrintModalProps {
  student: Student;
  printMode: CardPrintMode;
  onChangePrintMode: (mode: CardPrintMode) => void;
  onClose: () => void;
}

/**
 * Preview and print modal for a student's ATM-sized ID card (85.6mm x 53.98mm).
 */
export function StudentCardPrintModal({
  student,
  printMode,
  onChangePrintMode,
  onClose,
}: StudentCardPrintModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const pageCss =
    printMode === "cr80"
      ? `@page { size: 85.6mm 53.98mm; margin: 0; }`
      : `@page { size: A4 portrait; margin: 15mm; }`;

  return (
    <>
      <style>{pageCss}</style>

      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-card-modal-title"
        onClick={onClose}
      >
        <div
          className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2
                id="print-card-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                พิมพ์บัตรประจำตัวนักเรียน
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                วิทยาลัยเทคนิคระยอง · ขนาดมาตรฐานบัตร ATM (85.6 × 53.98 มม.)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4 px-6 py-5">
            {/* Print target selector */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onChangePrintMode("cr80")}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  printMode === "cr80"
                    ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600/20"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <CreditCard
                  className={`h-4 w-4 shrink-0 ${
                    printMode === "cr80" ? "text-blue-600" : "text-slate-400"
                  }`}
                />
                <div>
                  <div className="font-semibold">
                    พอดีบัตร ATM (85.6 × 53.98 มม.)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    สำหรับเครื่องพิมพ์บัตร / บันทึก PDF 1:1
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangePrintMode("a4")}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  printMode === "a4"
                    ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600/20"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <FileText
                  className={`h-4 w-4 shrink-0 ${
                    printMode === "a4" ? "text-blue-600" : "text-slate-400"
                  }`}
                />
                <div>
                  <div className="font-semibold">
                    วางบนกระดาษ A4 (พร้อมเส้นตัด)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    สำหรับเครื่องพิมพ์ทั่วไป (ขนาดบัตรคงที่)
                  </div>
                </div>
              </button>
            </div>

            {/* Live Card Preview Stage */}
            <div className="flex h-[230px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100/80 p-3 sm:h-[285px]">
              <div className="origin-center shadow-xl sm:scale-125">
                <StudentIdCard
                  student={student}
                  showCutBorder={printMode === "a4"}
                />
              </div>
            </div>

            <p className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-900">
              แนะนำ: ในหน้าต่างพิมพ์ของเบราว์เซอร์ ให้เปิด{" "}
              <span className="font-semibold">Background graphics</span>{" "}
              เพื่อให้แถบสีน้ำเงินของบัตรพิมพ์ออกมาครบถ้วน
            </p>

            {/* Footer actions */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
              >
                <Printer className="h-4 w-4" />
                พิมพ์บัตรนักเรียน
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
