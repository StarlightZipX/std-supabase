import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StudentManager } from "@/components/StudentManager";
import { createClient } from "@/lib/supabase/server";

async function AuthenticatedStudentPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub || data.claims.is_anonymous) {
    redirect("/login");
  }

  const userEmail =
    typeof data.claims.email === "string" ? data.claims.email : "";

  return <StudentManager userEmail={userEmail} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          กำลังตรวจสอบสิทธิ์ผู้ใช้งาน...
        </div>
      }
    >
      <AuthenticatedStudentPage />
    </Suspense>
  );
}
