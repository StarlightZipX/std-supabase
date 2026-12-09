# ระบบจัดการข้อมูลนักเรียน (Student Management CRUD · Supabase)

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

โปรเจคนี้ตั้งค่า Workflow ไว้ที่ `.github/workflows/ci-cd.yml`:

- **CI (`ci`):** ทำงานอัตโนมัติเมื่อ `push` หรือเปิด `pull_request` เข้า `main` เพื่อรัน `tsc --noEmit`, `npm run lint` และ `npm run build`
- **CD (`deploy-production`):** ทำงานหลัง `ci` ผ่านเมื่อ `push` ลง `main` (หรือกดรันแบบ `workflow_dispatch`) เพื่อ Build และ Deploy ขึ้น **Vercel Production**

### ขั้นตอนเปิดใช้งาน Auto-Deploy ขึ้น Vercel

1. **บน Vercel:** สร้าง/ลิงก์โปรเจคใน Vercel Dashboard (หรือรัน `vercel link` ในเครื่องเพื่อดูค่า `orgId` และ `projectId` ใน `.vercel/project.json`) และตั้ง Environment Variables ใน Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
2. **บน GitHub Repository (`Settings > Secrets and variables > Actions`):** เพิ่ม Repository Secrets 3 ค่า:
   - `VERCEL_TOKEN` (สร้างได้จาก Vercel Account Settings > Tokens)
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`
3. **บน Supabase Dashboard (`Authentication > URL Configuration`):** เพิ่ม URL ของเว็บที่ Deploy บน Vercel ลงใน **Site URL** และ **Redirect URLs** (เช่น `https://your-app.vercel.app/auth/confirm`) เพื่อให้ลิงก์ยืนยันอีเมลทำงานบน Production ได้
4. *(ทางเลือก)* หากเชื่อม GitHub Repo กับ Vercel Git Integration ไว้ด้วยแล้ว แนะนำเพิ่ม `vercel.json` (`{ "git": { "deploymentEnabled": false } }`) เพื่อไม่ให้ Vercel Deploy ซ้ำ 2 รอบกับ GitHub Actions
