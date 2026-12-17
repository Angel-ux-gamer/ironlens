# GEMINI.md — Dose & Symptom Architecture & Standards

## 1. Overview
**Dose & Symptom** is an offline-first, local-first Progressive Web App (PWA) designed for effortless, one-handed medication, fever, and symptom tracking when unwell or caring for a family member.

- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Icons:** `lucide-react` (high-legibility, thick-stroke `>= 24px` icons)
- **Local Database:** IndexedDB via `dexie` + `dexie-react-hooks` (zero accounts, 100% offline, reactive queries)
- **PDF & Report Export:** `jspdf` + `html2canvas` (1-page Doctor Visit Summary PDF) + `@media print` + WhatsApp/SMS text export

---

## 2. Folder & Module Architecture
```text
src/
├── app/
│   ├── globals.css          # Theme CSS variables, Night Care Mode, tabular-nums, print styles
│   ├── layout.tsx           # Plus Jakarta Sans, SEO/OpenGraph, PWA meta & viewport
│   └── page.tsx             # Main client application shell & state orchestration
├── components/
│   ├── BackupModal.tsx      # JSON export/import restore & data reset modal
│   ├── BottomNav.tsx        # One-handed thumb-zone bottom navigation (56px+ targets)
│   ├── DoctorSummaryModal.tsx # 1-page clinical report, PDF download, Print, Copy Text
│   ├── EditLogModal.tsx     # Edit timestamp (-15m/-20m/-30m/-1h presets or exact) & delete
│   ├── LogNowView.tsx       # Active Meds Quick-Tap cards + Symptom & Vitals Grid
│   ├── MedicationModal.tsx  # Add / Edit medication (name, dosage, safe interval, max/24h)
│   ├── MedsView.tsx         # Manage active & paused medications for current profile
│   ├── OnboardingFlow.tsx   # 2-step quick setup + 1-click "Sample Fever Care Kit" loader
│   ├── ProfileHeader.tsx    # Top Care Profiles switcher, Night Care toggle, Summary & Backup
│   ├── ProfileModal.tsx     # Add / Edit / Switch family care profiles
│   ├── PwaRegister.tsx      # Registers /sw.js and handles offline status banner
│   ├── TimelineView.tsx     # Grouped chronological log (Today/Yesterday/Earlier) + filters
│   └── UndoToast.tsx        # 5-second non-intrusive floating Undo toast
└── lib/
    ├── backup.ts            # Validated JSON backup export & restore helpers
    ├── clinical.ts          # Elapsed time, safe-interval math, fever grading, °F↔°C, SMS text
    ├── db.ts                # Dexie.js schema, types, and atomic CRUD helpers
    └── sample-data.ts       # Sample Fever Care Kit & common medication quick-pick presets
public/
├── manifest.json            # Web App Manifest (standalone, icons, theme colors)
├── sw.js                    # Offline cache-first / network-first service worker
├── icon-192.png           # PWA home screen icon (192×192)
├── icon-512.png           # PWA splash/install icon (512×512)
├── apple-touch-icon.png     # iOS home screen icon (180×180)
└── icon.svg                 # Vector favicon / clinical emblem
```

---

## 3. IndexedDB Schema (`DoseSymptomDB` via Dexie.js)

### Tables & Indexes
1. **`profiles`** (`id, name, relationship, createdAt`)
   - `id: string` (UUID)
   - `name: string` (e.g., `"Me"`, `"Leo"`, `"Mom"`)
   - `relationship: 'Me' | 'Kid' | 'Parent' | 'Partner' | 'Other'`
   - `color: string` (accent token for pill badge)
   - `createdAt: number` (epoch ms)

2. **`medications`** (`id, profileId, name, isActive, createdAt`)
   - `id: string`
   - `profileId: string`
   - `name: string` (e.g., `"Paracetamol"`)
   - `dosage: string` (e.g., `"500mg"`)
   - `intervalHours: number` (safe minimum interval, e.g., `4`, `6`, `8`)
   - `maxDosesPer24h?: number` (optional daily limit, e.g., `4`)
   - `isActive: boolean`
   - `createdAt: number`

3. **`logs`** (`id, profileId, type, timestamp, medicationId, [profileId+timestamp]`)
   - `id: string`
   - `profileId: string`
   - `type: 'dose' | 'temp' | 'pain' | 'hydration' | 'note'`
   - `timestamp: number` (epoch ms — editable for retroactive entries)
   - `medicationId?: string`
   - `medicationName?: string`
   - `dosage?: string`
   - `tempF?: number` (stored canonically in °F, displayed in user's preferred °F or °C)
   - `painLevel?: 1 | 2 | 3 | 4 | 5`
   - `bodyArea?: 'Head' | 'Throat' | 'Stomach' | 'Body Ache' | 'General'`
   - `hydrationGlasses?: number` (typically `1` per tap)
   - `noteText?: string`

4. **`settings`** (`id`)
   - `id: 'app-settings'`
   - `activeProfileId: string | null`
   - `tempUnit: 'F' | 'C'`
   - `nightMode: boolean`
   - `onboarded: boolean`

---

## 4. Strict UI/UX & Accessibility Standards

### Touch Targets & Ergonomics
- **Minimum Touch Target:** Every interactive control (`button`, `a`, filter pill, stepper, switch, list action) MUST have `min-h-[56px]` and `min-w-[56px]`.
- **Spacing:** Interactive groups use `gap-4` (`16px`) or larger to prevent mis-taps when sleepy or using one hand.
- **One-Handed Reachability:** Primary navigation sits in the bottom thumb zone; primary `"Log Dose Now"` buttons span full card width at the bottom of each medication card.

### Color Palette & Contrast
- **Day / Clinical Light Mode:**
  - Background: Soft Off-White `#F8FAFC`
  - Surface / Cards: `#FFFFFF` with `#CBD5E1` / `#E2E8F0` crisp borders
  - Primary Text: Deep Slate `#0F172A`
  - Primary Action: Cobalt Blue `#2563EB`
  - Warning / Due-Soon: Amber `#D97706`
  - Ready / Logged Success: Emerald `#059669`
  - Alert / High Fever: Crimson `#DC2626`
- **Night Care Mode (3 AM Mode):**
  - Background: True Black `#09090B` (OLED-friendly, minimal glare)
  - Elevated Surface: `#111114` with `#27272A` borders
  - Primary Text: `#FAFAFA`
  - Accents tuned for dark contrast without harsh bloom (`#3B82F6`, `#F59E0B`, `#10B981`, `#EF4444`)

### Typography
- **Font:** `Plus Jakarta Sans` (`next/font/google`), fallback system sans
- **Minimum Sizes:** `16px` (`text-base`) minimum body text, `24px+` (`text-2xl`) section/page headers
- **Tabular Numbers:** `tabular-nums` applied to all elapsed timers, timestamps, daily dose counts, and temperature readouts so live updates never cause layout shift.

---

## 5. Clinical Disclaimer
The application is strictly a personal tracking tool and displays a non-intrusive footer disclaimer on every screen:
> *"For personal tracking only. Always follow your doctor's or pharmacist's dosage instructions."*
