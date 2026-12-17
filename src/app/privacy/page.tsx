import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 pb-32 text-[#F8FAFC]">
      <Link
        href="/"
        className="il-pill mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-teal-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to IronLens
      </Link>

      <div className="glass-card p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
              IronLens Privacy Policy
            </h1>
            <p className="text-sm text-[#94A3B8]">Updated December 2026</p>
          </div>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[#94A3B8]">
          <p>
            <strong className="text-[#F8FAFC]">Account &amp; Workout Data:</strong> Your custom
            workout profiles, exercises, and workout/cardio logs are stored privately in your
            authenticated Supabase account using Row Level Security so only you can access your
            records.
          </p>
          <p>
            <strong className="text-[#F8FAFC]">AI Equipment Scanner:</strong> Photos you capture or
            upload in the AI Camera Scanner are sent securely to our server route (
            <code className="text-teal-300">/api/scan-equipment</code>) to identify gym equipment
            via the Gemini Vision API. Images are not stored permanently on our servers or shared
            with third-party advertisers.
          </p>
          <p>
            <strong className="text-[#F8FAFC]">UI Preference Storage:</strong> Your Glass / Solid
            interface preference is stored locally in your browser&apos;s{' '}
            <code className="text-teal-300">localStorage</code> and optionally synced to your
            account preferences.
          </p>
        </div>
      </div>
    </main>
  );
}
