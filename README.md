# 🎓 EduCenter — Production-Ready Educational Center PWA

A full-stack Progressive Web App (PWA) for educational centers with 3 distinct dashboards (**Admin**, **Teacher**, **Student**). Built with React, Vite, TypeScript, Tailwind CSS v4, and Supabase.

---

## 🌟 Key Features

- **Multi-Role Access**: Admin, Teacher, Student dashboards with protected routes and role-based Supabase Row Level Security (RLS).
- **Online Quiz System**: Multiple-choice & True/False questions with live countdown timer, auto-grading, and instant score reporting.
- **Attendance Register**: Mark present, absent, or late per class session with historical reporting.
- **Homework & PDF Notes**: Supabase Storage integration for uploading and downloading homework attachments and study materials.
- **Published Grades**: Exam, quiz, and assignment mark publishing with auto-calculated grade letters (A+, A, B, etc.).
- **Announcements & Notifications**: Center-wide and group-targeted announcement feed with push notification triggers via Firebase Cloud Messaging (FCM).
- **Progressive Web App**: Offline caching, Workbox strategies, service worker, and Add-to-Home-Screen prompt for iOS and Android.

---

## 🚀 Tech Stack

### Frontend
- **Framework**: React 18 + Vite + TypeScript
- **Styling**: Tailwind CSS v4 (with `@tailwindcss/vite`)
- **State & Data**: React Query v5 + Zustand
- **Routing**: React Router v6
- **Charts**: Recharts
- **Icons**: Lucide React
- **PWA**: `vite-plugin-pwa` (injectManifest strategy with unified SW)

### Backend
- **Database**: PostgreSQL (Supabase)
- **Auth**: Supabase Authentication (JWT)
- **Storage**: Supabase Storage (PDFs, Images)
- **Push Notifications**: Firebase Cloud Messaging (FCM)

---

## 🛠️ Local Development Setup

### 1. Clone & Install Dependencies
```bash
cd educational-center
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Setup Supabase Database
1. Go to your [Supabase Dashboard](https://supabase.com).
2. Open the **SQL Editor**.
3. Copy the contents of `supabase/migrations/001_initial_schema.sql` and run it.
4. (Optional) Run `supabase/seed.sql` to populate initial test classes and subjects.
5. Create storage buckets in Supabase Storage:
   - `assignments` (Public or Private)
   - `submissions` (Private)
   - `notes` (Public)

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Demo Login Accounts

After running the SQL migration, create test users in Supabase Auth or use the demo login UI:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@edu.com` | `password123` |
| Teacher | `teacher@edu.com` | `password123` |
| Student | `student@edu.com` | `password123` |

---

## 📱 PWA & Offline Testing

To test PWA installation and offline capabilities:
```bash
npm run build
npm run preview
```
Open Chrome DevTools → Application → Service Workers / Manifest.

---

## 🚀 Production Deployment (Vercel)

1. Push your repository to GitHub.
2. Import project into [Vercel](https://vercel.com).
3. Set the build command: `npm run build`
4. Set output directory: `dist`
5. Add Environment Variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, etc.).
6. Click **Deploy**.

---

## 🔒 Security Best Practices Implemented

- **Row Level Security (RLS)** enabled on all 20+ PostgreSQL tables.
- Performance-optimized RLS policies using `(SELECT auth.uid())` subqueries.
- Client-side input validation with Zod schemas.
- XSS prevention through React auto-escaping.
- Protected route guards preventing role escalation.

---

## 📄 License
MIT License. Free to use and customize.
