import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-100 px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-lg">
            กำลังโหลดหน้าเข้าสู่ระบบ...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
