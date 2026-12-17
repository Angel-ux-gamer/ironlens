'use client';

import { useState } from 'react';
import { Check, Crown, Sparkles, X } from 'lucide-react';
import type { ProPlan } from '@/lib/types';

interface ProPaywallModalProps {
  isOpen: boolean;
  reason?: string | null;
  currentPlan?: ProPlan | null;
  isPro?: boolean;
  onClose: () => void;
  onUpgrade: (plan: ProPlan) => void;
}

const PRO_PERKS = [
  {
    title: 'Unlimited AI Equipment Scans',
    note: 'Free: 3 scans/week',
  },
  {
    title: 'Unlimited Custom Routines',
    note: 'Free: up to 2',
  },
  {
    title: 'Full Offline Library & Priority Cloud Sync',
    note: null,
  },
  {
    title: 'Long-Term Progress, PR Tracking & CSV Export',
    note: null,
  },
  {
    title: 'Exclusive Glass Themes',
    note: 'Midnight Blue, Emerald Glass, Obsidian Gold',
  },
];

export function ProPaywallModal({
  isOpen,
  reason,
  currentPlan,
  isPro = false,
  onClose,
  onUpgrade,
}: ProPaywallModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<ProPlan>('yearly');

  if (!isOpen) return null;

  const isLifetime = selectedPlan === 'lifetime';
  const billingToggleIndex = selectedPlan === 'monthly' ? 0 : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-md sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-paywall-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#0A0C0F]/85 p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close IronLens Pro paywall"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#94A3B8] transition hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Glowing IronLens Pro Pill Badge */}
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/35 bg-teal-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200 shadow-[0_0_20px_rgba(45,212,191,0.3)]">
            <Crown className="h-3.5 w-3.5 text-teal-300" />
            <span>IronLens Pro</span>
          </span>
          {isPro && (
            <span className="rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
              Active {currentPlan ? `(${currentPlan})` : ''}
            </span>
          )}
        </div>

        <h2
          id="pro-paywall-title"
          className="pr-8 text-2xl font-extrabold tracking-tight text-[#F8FAFC]"
        >
          Train smarter with IronLens Pro
        </h2>
        <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#94A3B8]">
          {reason ||
            'Unlock unlimited AI equipment scans, unlimited custom routines, and exclusive Dark Liquid Glass themes.'}
        </p>

        {/* Sliding Segmented Monthly / Yearly Toggle */}
        <div className="mt-5">
          <div className="relative grid grid-cols-2 rounded-full border border-white/10 bg-black/50 p-1">
            {!isLifetime && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(50%-4px)] rounded-full border border-white/25 bg-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateX(${billingToggleIndex * 100}%)` }}
              />
            )}

            <button
              type="button"
              onClick={() => setSelectedPlan('monthly')}
              className={`relative z-10 flex min-h-[44px] items-center justify-center rounded-full text-xs font-bold transition ${
                selectedPlan === 'monthly' ? 'text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Monthly
            </button>

            <button
              type="button"
              onClick={() => setSelectedPlan('yearly')}
              className={`relative z-10 flex min-h-[44px] items-center justify-center gap-1.5 rounded-full text-xs font-bold transition ${
                selectedPlan === 'yearly' ? 'text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>Yearly</span>
              <span className="rounded-full border border-emerald-300/30 bg-emerald-400/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                Save 42%
              </span>
            </button>
          </div>

          {/* Selected Price Display */}
          <div className="mt-3 flex items-baseline justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                {selectedPlan === 'monthly'
                  ? 'Monthly Plan'
                  : selectedPlan === 'yearly'
                    ? 'Annual Plan · Best Value'
                    : 'Founding Lifetime Pass'}
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-[#F8FAFC]">
                {selectedPlan === 'monthly'
                  ? '₹129'
                  : selectedPlan === 'yearly'
                    ? '₹899'
                    : '₹1,499'}
                <span className="ml-1.5 text-xs font-semibold text-[#94A3B8]">
                  {selectedPlan === 'monthly'
                    ? '/ month'
                    : selectedPlan === 'yearly'
                      ? '/ year'
                      : 'one-time'}
                </span>
              </p>
            </div>
            {selectedPlan === 'yearly' && (
              <span className="rounded-full border border-teal-300/25 bg-teal-400/15 px-2.5 py-1 text-[11px] font-bold text-teal-200">
                ~₹75 / mo
              </span>
            )}
          </div>

          {/* Founding Lifetime Optional Link */}
          <div className="mt-2 text-center">
            <button
              type="button"
              onClick={() =>
                setSelectedPlan((prev) => (prev === 'lifetime' ? 'yearly' : 'lifetime'))
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                isLifetime
                  ? 'border border-amber-300/35 bg-amber-400/15 text-amber-200'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {isLifetime
                  ? 'Founding Lifetime Selected: ₹1,499 one-time'
                  : 'Or choose Founding Lifetime: ₹1,499 one-time'}
              </span>
            </button>
          </div>
        </div>

        {/* Pro Perks Checklist */}
        <ul className="mt-5 space-y-2.5">
          {PRO_PERKS.map((perk) => (
            <li key={perk.title} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-teal-300/30 bg-teal-400/20 text-teal-200">
                <Check className="h-3 w-3" strokeWidth={2.8} />
              </span>
              <div className="text-xs leading-snug">
                <span className="font-bold text-[#F8FAFC]">{perk.title}</span>
                {perk.note && (
                  <span className="ml-1.5 font-medium text-[#94A3B8]">({perk.note})</span>
                )}
              </div>
            </li>
          ))}
        </ul>

        {/* Primary Frosted White CTA */}
        <button
          type="button"
          onClick={() => onUpgrade(selectedPlan)}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#060709] shadow-[0_8px_28px_rgba(255,255,255,0.16)] transition hover:bg-white/90 active:scale-98"
        >
          <Crown className="h-4 w-4" />
          <span>{isPro ? 'Switch / Manage Pro Plan' : 'Upgrade to Pro'}</span>
        </button>

        <p className="mt-2.5 text-center text-[11px] font-medium text-[#64748B]">
          Cancel anytime · Synced securely via Supabase &amp; Razorpay
        </p>
      </div>
    </div>
  );
}
