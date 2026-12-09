# ระบบจัดการข้อมูลนักเรียน (Student Management CRUD · Supabase)

[![CI/CD Pipeline](https://github.com/StarlightZipX/std-supabase/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/StarlightZipX/std-supabase/actions/workflows/ci-cd.yml)

> 🌐 **เข้าใช้งานเว็บแอป (Production):** [https://std-supabase.vercel.app](https://std-supabase.vercel.app)  
> 🚀 **ดูสถานะ Deployments:** [GitHub Deployments](https://github.com/StarlightZipX/std-supabase/deployments) · [GitHub Actions](https://github.com/StarlightZipX/std-supabase/actions)

เว็บแอปพลิเคชันสำหรับจัดการข้อมูลนักเรียน (**วิทยาลัยเทคนิคระยอง**) สร้างด้วย **Next.js (App Router + TypeScript + Tailwind CSS)** เชื่อมต่อกับ **Supabase Database, Storage และ Authentication**

## ฟีเจอร์หลัก

- **Authentication (Supabase Auth):** ต้องเข้าสู่ระบบด้วย Email / Password (รองรับการสมัครสมาชิกและยืนยันอีเมลผ่าน `/auth/confirm`) ก่อนเข้าใช้งานหน้าจัดการข้อมูล พร้อมปกป้องทั้งระดับ Route (`src/proxy.ts`) และระดับฐานข้อมูล/ไฟล์ (RLS `TO authenticated`)
- **Student CRUD (`public.student`):**
  - รหัสนักศึกษา (`sid`) ตัวเลข 11 หลัก (เช่น `69319010001`) พร้อมตรวจสอบความถูกต้องและป้องกันรหัสซ้ำ
  - เพิ่ม ค้นหา เรียงลำดับ แก้ไข และลบข้อมูลนักเรียน (`sid`, `sname`, `phone`, `image`, `created_at`)
- **Supabase Storage + ลดขนาดรูปภาพอัตโนมัติ:**
  - บีบอัดรูปภาพฝั่ง Client ให้ไม่เกิน `800 KB` ก่อนอัปโหลดขึ้น Bucket `student-images`
  - ลบไฟล์รูปเก่าออกจาก Storage อัตโนมัติเมื่อเปลี่ยนรูปหรือลบรายชื่อนักเรียน
- **พิมพ์บัตรประจำตัวนักเรียน (CR80 ATM Size):**
  - ปุ่มพิมพ์บัตรนักเรียนแนวนอนขนาดมาตรฐานบัตร ATM (`85.6 × 53.98 มม.`) โทนสีขาว-น้ำเงิน พร้อมตัวเลือกพิมพ์พอดีบัตรหรือวางบนกระดาษ A4 พร้อมเส้นตัด

## การตั้งค่าและรันโปรเจค

1. ติดตั้ง Dependencies:

```bash
npm install
```

2. คัดลอกไฟล์ตัวอย่างตัวแปรสภาพแวดล้อมเป็น `.env.local` แล้วใส่ค่าจากโปรเจค Supabase ของคุณ:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_publishable_key
```

3. ตรวจสอบให้แน่ใจว่าฐานข้อมูล Supabase มีตาราง `public.student`, Bucket `student-images` และ RLS Policies สำหรับ `authenticated` เรียบร้อยแล้ว

4. รันเซิร์ฟเวอร์พัฒนา:

```bash
npm run dev
```

เปิดใช้งานได้ที่ [http://localhost:3000](http://localhost:3000)

## CI/CD (GitHub Actions + Vercel)

โปรเจคนี้ตั้งค่า Workflow ไว้ที่ `.github/workflows/ci-cd.yml` และเชื่อมกับ **Vercel Git Integration** แล้ว:

- **CI (`ci`):** ทำงานอัตโนมัติเมื่อ `push` หรือเปิด `pull_request` เข้า `main` เพื่อรัน `npx next typegen && npx tsc --noEmit`, `npm run lint` และ `npm run build`
- **CD (`Vercel`):** ทุกครั้งที่ `push` ลง `main` โปรเจคจะถูก Build และ Deploy อัตโนมัติไปยัง [https://std-supabase.vercel.app](https://std-supabase.vercel.app)

### การตั้งค่าเพิ่มเติมสำหรับ Production

1. **บน Supabase Dashboard (`Authentication > URL Configuration`):** เพิ่ม `https://std-supabase.vercel.app` ใน **Site URL** และ `https://std-supabase.vercel.app/auth/confirm` ใน **Redirect URLs** เพื่อให้ลิงก์ยืนยันอีเมลทำงานบนเว็บจริงได้
2. **การสั่ง Deploy ผ่าน GitHub Actions CLI (ทางเลือก):** หากต้องการให้ GitHub Actions เป็นตัวสั่ง Deploy แทน Vercel Git Integration ให้เพิ่ม Repository Secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) และตั้ง `"git": { "deploymentEnabled": false }` ใน `vercel.json`
