# IronLens

A mobile-first AI fitness Progressive Web App (PWA) built with **Next.js (App Router)**, **Tailwind CSS**, **Supabase (Auth + PostgreSQL)**, and **Google Gemini Vision**. Ready to deploy on Vercel and package as an Android APK via PWABuilder.

---

## Key Features
- **Dual UI System (`Glass | Solid`):**
  - **Glass UI (Default):** Diagonal pastel gradient (`#C6E6DF → #F7F3EB → #FBD9C4`), frosted translucent cards (`backdrop-blur-xl`), floating frosted bottom navigation.
  - **Solid UI:** Flat off-white background (`#F4F6F8`), crisp opaque white cards, solid white bottom navigation, and zero `backdrop-blur` for maximum performance on all devices.
  - Switchable via the quick-switch icon in the Home header or in **My Profiles / Settings** (persisted in `localStorage` via `data-ui-style` on `<html>`).
- **Four Main Screens:**
  1. **Home:** Personalized greeting, Today's Progress circular completion ring (`%`), Weekly Activity 7-day bar chart, and 2×2 Quick Actions (*Start Workout*, *Scan Equipment*, *Cardio Log*, *My Routines*).
  2. **Explore:** Pill search bar, horizontal category filter pills (*All, Strength, Cardio, HIIT, Chest, Back, Legs, Shoulders, Arms, Core*), workout cards, Workout Detail view, and live interactive workout runner.
  3. **AI Camera Scanner (Raised Center Button):** Mobile camera capture (`capture="environment"`) or photo upload compressed client-side and analyzed via `/api/scan-equipment` (`process.env.GEMINI_API_KEY`). Returns Equipment Name, Category, Adjustment & Safety Tips, and Exercises with **"Add to Profile"** actions.
  4. **My Profiles (Custom Workouts & Settings):** Protected by Supabase Auth (Email/Password login & signup). Zero pre-populated local profiles—all custom routines, exercises, workout/cardio logs, and goals sync directly to your Supabase PostgreSQL account.

---

## Setup Instructions

### 1. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-gemini-api-key
```

### 2. Initialize Supabase Database
Open your **Supabase Dashboard → SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql). This creates `user_preferences`, `workout_profiles`, `workout_profile_exercises`, and `workout_logs` with Row Level Security (`auth.uid() = user_id`).

### 3. Run Locally
```bash
npm install
npm run dev
```

### 4. Deploy to Vercel & Package for Android (PWABuilder)
1. Push to GitHub and import into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
3. Deploy and pass your Vercel HTTPS URL to [PWABuilder](https://www.pwabuilder.com/) to generate your Android APK / Play Store bundle.
