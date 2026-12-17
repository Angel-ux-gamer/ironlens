# Google Play Store & Gemini AI Setup Guide

Your **Dose & Symptom** app is configured as a Trusted Web Activity (TWA)-ready PWA with AI Medicine Guide support.

---

## Step 1: Enable Live Gemini AI Medicine Lookups & Strip Scanning

1. Get a free or paid Gemini API key from **Google AI Studio**: https://aistudio.google.com/apikey
2. Add the key to your Vercel production environment:
   ```bash
   npx vercel env add GEMINI_API_KEY production
   ```
   (Paste your API key when prompted, then redeploy with `npx vercel deploy --project dose-and-symptom --prod --yes`.)
3. For local development, create `.env.local` in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *Note:* Common medicines (`Paracetamol`, `Ibuprofen`, `Amoxicillin`, `Cetirizine`) also work out-of-the-box offline via the built-in clinical reference library, and every AI lookup is automatically cached on-device in IndexedDB.

---

## Step 2: Generate Your Google Play Android App Bundle (`.aab`)

Because Java/Android SDK is not required when using **PWABuilder**, this is the fastest way to package your live site for Play Store:

1. Open **https://www.pwabuilder.com/**
2. Enter your live URL: **`https://dose-and-symptom.vercel.app`** and click **Start**.
3. Click **Package for stores** → **Android (Google Play)** → **Generate Package**.
   - Package ID: `com.doseandsymptom.app`
   - App name: `Dose & Symptom`
   - Signing key: Choose **Create new** (and **save your `.keystore` file & passwords safely!**).
4. Download the `.zip` from PWABuilder — inside you will find:
   - `Dose & Symptom.aab` (upload this to Google Play Console)
   - `assetlinks.json` (contains your app's SHA-256 fingerprint)

---

## Step 3: Remove the Browser URL Bar inside the Android App (Digital Asset Links)

1. Open [public/.well-known/assetlinks.json](public/.well-known/assetlinks.json).
2. Replace `REPLACE_WITH_YOUR_PLAY_APP_SIGNING_SHA256_FINGERPRINT` with the SHA-256 fingerprint from PWABuilder (and later, after uploading to Play Console, also add Google Play App Signing's SHA-256 from **Play Console → Setup → App Signing**).
3. Redeploy to Vercel so `https://dose-and-symptom.vercel.app/.well-known/assetlinks.json` serves the live fingerprint.

---

## Step 4: Pass Google Play Console Review (Health & Medical Apps)

In **Google Play Console**:
- **Privacy Policy URL:** `https://dose-and-symptom.vercel.app/privacy`
- **Medical Disclaimer URL:** `https://dose-and-symptom.vercel.app/medical-disclaimer`
- **App Content → Health Apps Declaration:** Select **Medication and symptom tracking / Health education** and link to the privacy policy and medical disclaimer above.
- **Data Safety:** Declare that health logs stay on-device (not shared with third parties), and only explicit AI medicine lookup queries/photos are transmitted for generating medicine guides.
