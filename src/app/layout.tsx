import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ระบบจัดการข้อมูลนักเรียน | Supabase CRUD",
  description:
    "เว็บแอปพลิเคชันสำหรับเพิ่ม ดู แก้ไข และลบข้อมูลนักเรียนในตาราง public.student บน Supabase",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
