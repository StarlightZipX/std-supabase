# ระบบจัดการข้อมูลนักเรียน (Student Management CRUD · Supabase)

[![CI/CD Pipeline](https://github.com/StarlightZipX/std-supabase/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/StarlightZipX/std-supabase/actions/workflows/ci-cd.yml)

> 🌐 **เข้าใช้งานเว็บแอป (Vercel):** [https://std-supabase.vercel.app](https://std-supabase.vercel.app)  
> 🔷 **เข้าใช้งานเว็บแอป (Netlify):** [https://std-supabase-3oca.netlify.app](https://std-supabase-3oca.netlify.app)  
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

## CI/CD (GitHub Actions + Vercel + Netlify)

โปรเจคนี้ตั้งค่า Workflow ไว้ที่ `.github/workflows/ci-cd.yml`:

- **CI (`ci`):** ทำงานอัตโนมัติเมื่อ `push` หรือเปิด `pull_request` เข้า `main` เพื่อรัน `npx next typegen && npx tsc --noEmit`, `npm run lint` และ `npm run build`
- **CD — Vercel (`deploy-production`):** เชื่อมกับ **Vercel Git Integration** แล้ว ทุกการ `push` ลง `main` จะ Deploy ไปยัง [https://std-supabase.vercel.app](https://std-supabase.vercel.app) อัตโนมัติ
- **CD — Netlify (`deploy-netlify`):** มี `netlify.toml` พร้อมรองรับ Next.js 16 (Node 24 + `SECRETS_SCAN_OMIT_KEYS` สำหรับ `NEXT_PUBLIC_*`)

### การตั้งค่าเพิ่มเติมสำหรับ Production

1. **บน Supabase Dashboard (`Authentication > URL Configuration`):** เพิ่มโดเมนของเว็บที่ใช้งานจริงลงใน **Site URL** และ **Redirect URLs** เพื่อให้ลิงก์ยืนยันอีเมลทำงานได้:
   - `https://std-supabase.vercel.app/auth/confirm`
   - `https://std-supabase-3oca.netlify.app/auth/confirm`
2. **เปิด Auto-Deploy บน Netlify ผ่าน GitHub Actions (หรือเชื่อม Git ใน Netlify UI):**
   - **วิธี A (GitHub Actions):** เพิ่ม Secrets `NETLIFY_AUTH_TOKEN` (จาก Netlify User Settings > Applications > Personal access tokens) และ `NETLIFY_SITE_ID` (`18c85256-d6f1-4f5a-97b2-df3309300625`) ใน GitHub Repository Secrets
   - **วิธี B (Netlify Git CD):** เข้าไปที่ [Netlify Project Settings](https://app.netlify.com/projects/std-supabase-3oca) แล้วเชื่อม Repo `StarlightZipX/std-supabase` โดยตรง
3. **การสั่ง Deploy ขึ้น Vercel ผ่าน GitHub Actions CLI (ทางเลือก):** เพิ่ม Repository Secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) และตั้ง `"git": { "deploymentEnabled": false }` ใน `vercel.json`
