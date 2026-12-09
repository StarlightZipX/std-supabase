"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Database,
  GraduationCap,
  ImageIcon,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import {
  StudentCardPrintModal,
  type CardPrintMode,
} from "@/components/StudentCardPrintModal";
import { StudentFormModal } from "@/components/StudentFormModal";
import { StudentIdCard } from "@/components/StudentIdCard";
import { ToastList, type ToastItem } from "@/components/ToastList";
import { normalizeStudentImageSrc } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import {
  deleteStudentWithImage,
  fetchStudents,
  formatThaiDateTime,
  saveStudentWithImage,
  type NormalizedStudentInput,
} from "@/lib/students";
import type { Student } from "@/types/database";

type SortOption = "sid_asc" | "sid_desc" | "sname_asc" | "created_desc";

interface StudentManagerProps {
  userEmail: string;
}

/**
 * Interactive Student CRUD dashboard backed by Supabase public.student.
 */
export function StudentManager({ userEmail }: StudentManagerProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("sid_asc");

  const [formState, setFormState] = useState<{
    open: boolean;
    student: Student | null;
  }>({ open: false, student: null });
  const [submitting, setSubmitting] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteServerError, setDeleteServerError] = useState<string | null>(
    null,
  );

  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);
  const [printTarget, setPrintTarget] = useState<Student | null>(null);
  const [printMode, setPrintMode] = useState<CardPrintMode>("cr80");

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);

  const pushToast = useCallback(
    (type: ToastItem["type"], message: string) => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    [],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadInitialStudents() {
      try {
        const rows = await fetchStudents();
        if (!ignore) {
          setStudents(rows);
          setLoadError(null);
          setLastUpdated(
            new Intl.DateTimeFormat("th-TH", { timeStyle: "medium" }).format(
              new Date(),
            ),
          );
        }
      } catch (error) {
        if (!ignore) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "ไม่สามารถโหลดข้อมูลจาก Supabase ได้",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadInitialStudents();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!previewStudent) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPreviewStudent(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewStudent]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const rows = await fetchStudents();
      setStudents(rows);
      setLoadError(null);
      setLastUpdated(
        new Intl.DateTimeFormat("th-TH", { timeStyle: "medium" }).format(
          new Date(),
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "ไม่สามารถรีเฟรชข้อมูลจาก Supabase ได้";
      setLoadError(message);
      pushToast("error", message);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        pushToast("error", `ออกจากระบบไม่สำเร็จ: ${error.message}`);
        return;
      }
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function openCreateModal() {
    setFormServerError(null);
    setFormState({ open: true, student: null });
  }

  function openEditModal(student: Student) {
    setFormServerError(null);
    setFormState({ open: true, student });
  }

  function openDeleteModal(student: Student) {
    setDeleteServerError(null);
    setDeleteTarget(student);
  }

  async function handleFormSubmit(values: NormalizedStudentInput) {
    setSubmitting(true);
    setFormServerError(null);
    try {
      const saved = await saveStudentWithImage(values, formState.student);
      if (formState.student) {
        const originalSid = formState.student.sid;
        setStudents((prev) =>
          prev.map((row) => (row.sid === originalSid ? saved : row)),
        );
        pushToast(
          "success",
          `แก้ไขข้อมูล "${saved.sname ?? saved.sid}" (SID ${saved.sid}) เรียบร้อยแล้ว`,
        );
      } else {
        setStudents((prev) => [...prev, saved]);
        pushToast(
          "success",
          `เพิ่ม "${saved.sname ?? saved.sid}" (SID ${saved.sid}) เรียบร้อยแล้ว`,
        );
      }
      setFormState({ open: false, student: null });
    } catch (error) {
      setFormServerError(
        error instanceof Error
          ? error.message
          : "เกิดข้อผิดพลาดระหว่างบันทึกข้อมูล",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteServerError(null);
    try {
      await deleteStudentWithImage(deleteTarget);
      setStudents((prev) =>
        prev.filter((row) => row.sid !== deleteTarget.sid),
      );
      pushToast(
        "success",
        `ลบข้อมูล "${deleteTarget.sname ?? deleteTarget.sid}" (SID ${deleteTarget.sid}) เรียบร้อยแล้ว`,
      );
      setDeleteTarget(null);
    } catch (error) {
      setDeleteServerError(
        error instanceof Error
          ? error.message
          : "เกิดข้อผิดพลาดระหว่างลบข้อมูล",
      );
    } finally {
      setDeleting(false);
    }
  }

  const filteredAndSortedStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? students.filter((student) => {
          const sidMatch = String(student.sid).includes(query);
          const nameMatch = (student.sname ?? "").toLowerCase().includes(query);
          const phoneMatch = (student.phone ?? "").toLowerCase().includes(query);
          return sidMatch || nameMatch || phoneMatch;
        })
      : students;

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "sid_desc":
          return b.sid - a.sid;
        case "sname_asc":
          return (a.sname ?? "").localeCompare(b.sname ?? "", "th");
        case "created_desc":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "sid_asc":
        default:
          return a.sid - b.sid;
      }
    });
  }, [searchQuery, sortBy, students]);

  const studentsWithPhone = useMemo(
    () => students.filter((student) => Boolean(student.phone?.trim())).length,
    [students],
  );

  const studentsWithImage = useMemo(
    () => students.filter((student) => Boolean(student.image?.trim())).length,
    [students],
  );

  const previewImageSrc = previewStudent
    ? normalizeStudentImageSrc(previewStudent.image)
    : null;

  return (
    <>
      <div className="min-h-screen bg-slate-50 text-slate-900 print:hidden">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                <Database className="h-3.5 w-3.5 text-emerald-600" />
                <span>Supabase · public.student (Authenticated RLS)</span>
              </div>
              {userEmail && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">
                  <User className="h-3.5 w-3.5 text-blue-600" />
                  <span>{userEmail}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  ระบบจัดการข้อมูลนักเรียน
                </h1>
                <p className="text-sm text-slate-500">
                  เพิ่ม ค้นหา แก้ไข พิมพ์บัตร และจัดเก็บรูปใน Supabase Storage (≤ 800 KB)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 sm:flex-initial"
            >
              <Plus className="h-4 w-4" />
              เพิ่มนักเรียน
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              title="ออกจากระบบ"
            >
              <LogOut className="h-4 w-4" />
              <span>{signingOut ? "กำลังออก..." : "ออกจากระบบ"}</span>
            </button>
          </div>
        </header>

        {/* Summary Cards */}
        <section
          aria-label="สรุปข้อมูลนักเรียน"
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                นักเรียนทั้งหมด
              </span>
              <Users className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? "—" : students.length}
              <span className="ml-1.5 text-sm font-normal text-slate-500">
                คน
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                มีเบอร์โทรศัพท์
              </span>
              <Phone className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? "—" : studentsWithPhone}
              <span className="ml-1.5 text-sm font-normal text-slate-500">
                / {loading ? "—" : students.length} คน
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                มีรูปภาพแนบ
              </span>
              <ImageIcon className="h-4 w-4 text-violet-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? "—" : studentsWithImage}
              <span className="ml-1.5 text-sm font-normal text-slate-500">
                / {loading ? "—" : students.length} คน
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                กำลังแสดงผล
              </span>
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-2xl font-bold text-slate-900">
                {loading ? "—" : filteredAndSortedStudents.length}
                <span className="ml-1.5 text-sm font-normal text-slate-500">
                  รายการ
                </span>
              </p>
              {lastUpdated && (
                <span className="text-xs text-slate-400">
                  อัปเดต {lastUpdated}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Main Content Card */}
        <main className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="ค้นหาด้วยรหัสนักศึกษา 11 หลัก, ชื่อ-นามสกุล หรือเบอร์โทรศัพท์..."
                aria-label="ค้นหาข้อมูลนักเรียน"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                  aria-label="ล้างคำค้นหา"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <ArrowUpDown className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as SortOption)
                  }
                  aria-label="เรียงลำดับข้อมูล"
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="sid_asc">รหัส (น้อย → มาก)</option>
                  <option value="sid_desc">รหัส (มาก → น้อย)</option>
                  <option value="sname_asc">ชื่อ (ก → ฮ)</option>
                  <option value="created_desc">เพิ่มล่าสุด</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing || loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                title="โหลดข้อมูลใหม่"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">รีเฟรช</span>
              </button>
            </div>
          </div>

          {/* Error State */}
          {loadError && (
            <div
              role="alert"
              className="m-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold">ไม่สามารถเชื่อมต่อฐานข้อมูลได้</p>
                <p className="mt-0.5 text-xs text-red-700">{loadError}</p>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
              >
                ลองใหม่
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredAndSortedStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                {searchQuery
                  ? "ไม่พบรายชื่อนักเรียนที่ตรงกับคำค้นหา"
                  : "ยังไม่มีข้อมูลนักเรียนในระบบ"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {searchQuery
                  ? `ลองค้นหาด้วยคำอื่น หรือล้างคำค้นหา "${searchQuery}"`
                  : "เริ่มต้นเพิ่มข้อมูลนักเรียนคนแรกเข้าสู่ตาราง public.student ได้เลย"}
              </p>
              <div className="mt-5">
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    ล้างคำค้นหา
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    เพิ่มนักเรียนคนแรก
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3.5">รูปภาพ</th>
                      <th className="px-5 py-3.5">รหัสนักศึกษา (SID)</th>
                      <th className="px-5 py-3.5">ชื่อ-นามสกุล</th>
                      <th className="px-5 py-3.5">เบอร์โทรศัพท์</th>
                      <th className="px-5 py-3.5">วันที่สร้าง</th>
                      <th className="px-5 py-3.5 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAndSortedStudents.map((student) => {
                      const imgSrc = normalizeStudentImageSrc(student.image);
                      return (
                        <tr
                          key={student.sid}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3">
                            {imgSrc ? (
                              <button
                                type="button"
                                onClick={() => setPreviewStudent(student)}
                                className="relative block h-11 w-11 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                                title="คลิกเพื่อดูรูปขนาดใหญ่"
                              >
                                <Image
                                  src={imgSrc}
                                  alt={student.sname ?? String(student.sid)}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              </button>
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                                <User className="h-5 w-5" />
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                            {student.sid}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            {student.sname || (
                              <span className="italic text-slate-400">
                                (ไม่ระบุชื่อ)
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-slate-600">
                            {student.phone || (
                              <span className="font-sans text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500">
                            {formatThaiDateTime(student.created_at)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(student)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(student)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                ลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setPrintTarget(student)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:border-blue-200 hover:bg-blue-50"
                                title="พิมพ์บัตรนักเรียน (ขนาด ATM)"
                                aria-label={`พิมพ์บัตรนักเรียน ${student.sname ?? student.sid}`}
                              >
                                <Printer className="h-3.5 w-3.5" />
                                พิมพ์
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filteredAndSortedStudents.map((student) => {
                  const imgSrc = normalizeStudentImageSrc(student.image);
                  return (
                    <div key={student.sid} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {imgSrc ? (
                            <button
                              type="button"
                              onClick={() => setPreviewStudent(student)}
                              className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                              title="คลิกเพื่อดูรูปขนาดใหญ่"
                            >
                              <Image
                                src={imgSrc}
                                alt={student.sname ?? String(student.sid)}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </button>
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                              <User className="h-5 w-5" />
                            </div>
                          )}

                          <div>
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
                              SID {student.sid}
                            </span>
                            <h3 className="mt-1 font-semibold text-slate-900">
                              {student.sname || "(ไม่ระบุชื่อ)"}
                            </h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                            aria-label={`แก้ไข ${student.sname ?? student.sid}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(student)}
                            className="rounded-lg border border-slate-200 p-2 text-red-600 hover:bg-red-50"
                            aria-label={`ลบ ${student.sname ?? student.sid}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintTarget(student)}
                            className="rounded-lg border border-slate-200 p-2 text-blue-700 hover:bg-blue-50"
                            aria-label={`พิมพ์บัตร ${student.sname ?? student.sid}`}
                            title="พิมพ์บัตรนักเรียน (ขนาด ATM)"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5 font-mono text-slate-700">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {student.phone || "-"}
                        </span>
                        <span>{formatThaiDateTime(student.created_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>

      {formState.open && (
        <StudentFormModal
          key={formState.student ? `edit-${formState.student.sid}` : "create"}
          student={formState.student}
          submitting={submitting}
          serverError={formServerError}
          onClose={() => {
            if (!submitting) {
              setFormState({ open: false, student: null });
            }
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          key={`delete-${deleteTarget.sid}`}
          student={deleteTarget}
          deleting={deleting}
          serverError={deleteServerError}
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      )}

      {previewStudent && previewImageSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="รูปภาพนักเรียน"
          onClick={() => setPreviewStudent(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {previewStudent.sname || "(ไม่ระบุชื่อ)"}
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  SID {previewStudent.sid} · Supabase Storage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-4/3 w-full bg-slate-100">
              <Image
                src={previewImageSrc}
                alt={previewStudent.sname ?? String(previewStudent.sid)}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {printTarget && (
        <StudentCardPrintModal
          student={printTarget}
          printMode={printMode}
          onChangePrintMode={setPrintMode}
          onClose={() => setPrintTarget(null)}
        />
      )}

      <ToastList toasts={toasts} onDismiss={dismissToast} />
      </div>

      {printTarget && (
        <div
          className={
            printMode === "cr80"
              ? "hidden print:block"
              : "hidden print:flex print:justify-center print:pt-4"
          }
        >
          <StudentIdCard
            student={printTarget}
            showCutBorder={printMode === "a4"}
          />
        </div>
      )}
    </>
  );
}
