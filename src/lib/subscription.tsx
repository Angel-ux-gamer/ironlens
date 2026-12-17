'use client';

/*
 * Supabase SQL Snippet (run in Supabase Dashboard -> SQL Editor):
 *
 * create table if not exists public.profiles (
 *   id uuid primary key references auth.users(id) on delete cascade,
 *   is_pro boolean not null default false,
 *   pro_plan text check (pro_plan in ('monthly', 'yearly', 'lifetime')),
 *   scans_used_this_week integer not null default 0,
 *   scans_reset_at timestamptz not null default now(),
 *   glass_tint text not null default 'default' check (glass_tint in ('default', 'midnight', 'emerald', 'gold')),
 *   updated_at timestamptz not null default now()
 * );
 *
 * -- If your profiles table already exists, run:
 * alter table public.profiles
 *   add column if not exists is_pro boolean not null default false,
 *   add column if not exists pro_plan text,
 *   add column if not exists scans_used_this_week integer not null default 0,
 *   add column if not exists scans_reset_at timestamptz not null default now(),
 *   add column if not exists glass_tint text not null default 'default';
 *
 * alter table public.profiles enable row level security;
 * create policy "Users can manage own profiles"
 *   on public.profiles for all
 *   using (auth.uid() = id)
 *   with check (auth.uid() = id);
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from './supabase/client';
import type { GlassTint, ProPlan, SubscriptionState } from './types';

export const FREE_WEEKLY_SCAN_LIMIT = 3;
export const FREE_MAX_ROUTINES = 2;

const LOCAL_SCAN_KEY = 'ironlens-free-scans';
const LOCAL_TINT_KEY = 'ironlens-glass-tint';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface LocalScanRecord {
  scansUsedThisWeek: number;
  scansResetAt: string;
}

function readLocalScans(): LocalScanRecord {
  const nowIso = new Date().toISOString();
  try {
    const raw = window.localStorage.getItem(LOCAL_SCAN_KEY);
    if (!raw) return { scansUsedThisWeek: 0, scansResetAt: nowIso };
    const parsed = JSON.parse(raw) as Partial<LocalScanRecord>;
    const resetAtMs = parsed.scansResetAt ? new Date(parsed.scansResetAt).getTime() : 0;
    if (!resetAtMs || Date.now() - resetAtMs >= SEVEN_DAYS_MS) {
      const fresh = { scansUsedThisWeek: 0, scansResetAt: nowIso };
      window.localStorage.setItem(LOCAL_SCAN_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return {
      scansUsedThisWeek: Math.max(0, Number(parsed.scansUsedThisWeek) || 0),
      scansResetAt: new Date(resetAtMs).toISOString(),
    };
  } catch {
    return { scansUsedThisWeek: 0, scansResetAt: nowIso };
  }
}

function writeLocalScans(record: LocalScanRecord): void {
  try {
    window.localStorage.setItem(LOCAL_SCAN_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

function readLocalTint(): GlassTint {
  try {
    const saved = window.localStorage.getItem(LOCAL_TINT_KEY);
    if (saved === 'midnight' || saved === 'emerald' || saved === 'gold') {
      return saved;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

function applyGlassTintAttribute(tint: GlassTint): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-glass-tint', tint);
  }
}

interface SubscriptionContextValue extends SubscriptionState {
  isLoading: boolean;
  scansRemaining: number;
  canScan: boolean;
  canCreateRoutine: (currentRoutineCount: number) => boolean;
  consumeScanQuota: () => Promise<void>;
  setGlassTint: (tint: GlassTint) => Promise<void>;
  paywallOpen: boolean;
  paywallReason: string | null;
  openPaywall: (reason?: string) => void;
  closePaywall: () => void;
}

const DEFAULT_SUBSCRIPTION: SubscriptionState = {
  isPro: false,
  proPlan: null,
  scansUsedThisWeek: 0,
  scansResetAt: new Date(0).toISOString(),
  glassTint: 'default',
};

const SubscriptionContext = createContext<SubscriptionContextValue>({
  ...DEFAULT_SUBSCRIPTION,
  isLoading: false,
  scansRemaining: FREE_WEEKLY_SCAN_LIMIT,
  canScan: true,
  canCreateRoutine: (count) => count < FREE_MAX_ROUTINES,
  consumeScanQuota: async () => {},
  setGlassTint: async () => {},
  paywallOpen: false,
  paywallReason: null,
  openPaywall: () => {},
  closePaywall: () => {},
});

export function SubscriptionProvider({
  user,
  children,
}: {
  user: User | null;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<SubscriptionState>(DEFAULT_SUBSCRIPTION);
  const [isLoading, setIsLoading] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallReason, setPaywallReason] = useState<string | null>(null);

  // Sync from Supabase `profiles` when signed in; otherwise fall back to Free tier + localStorage
  useEffect(() => {
    let active = true;

    const loadGuest = () => {
      const localScans = readLocalScans();
      if (!active) return;
      applyGlassTintAttribute('default');
      setState({
        isPro: false,
        proPlan: null,
        scansUsedThisWeek: localScans.scansUsedThisWeek,
        scansResetAt: localScans.scansResetAt,
        glassTint: 'default',
      });
    };

    const loadFromSupabase = async (currentUser: User) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        loadGuest();
        return;
      }

      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, is_pro, pro_plan, scans_used_this_week, scans_reset_at, glass_tint')
          .eq('id', currentUser.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          // Graceful fallback if profiles table/columns aren't migrated yet
          loadGuest();
          return;
        }

        const nowIso = new Date().toISOString();

        if (!data) {
          const initial: SubscriptionState = {
            isPro: false,
            proPlan: null,
            scansUsedThisWeek: 0,
            scansResetAt: nowIso,
            glassTint: 'default',
          };
          await supabase.from('profiles').upsert(
            {
              id: currentUser.id,
              is_pro: false,
              pro_plan: null,
              scans_used_this_week: 0,
              scans_reset_at: nowIso,
              glass_tint: 'default',
              updated_at: nowIso,
            },
            { onConflict: 'id' }
          );
          if (!active) return;
          applyGlassTintAttribute('default');
          setState(initial);
          return;
        }

        const isPro = Boolean(data.is_pro);
        const proPlan: ProPlan | null =
          data.pro_plan === 'monthly' ||
          data.pro_plan === 'yearly' ||
          data.pro_plan === 'lifetime'
            ? data.pro_plan
            : null;

        let scansUsed = Math.max(0, Number(data.scans_used_this_week) || 0);
        let resetAt = data.scans_reset_at || nowIso;

        const resetAtMs = new Date(resetAt).getTime();
        if (!resetAtMs || Date.now() - resetAtMs >= SEVEN_DAYS_MS) {
          scansUsed = 0;
          resetAt = nowIso;
          await supabase
            .from('profiles')
            .update({
              scans_used_this_week: 0,
              scans_reset_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', currentUser.id);
        }

        const dbTint = data.glass_tint;
        const resolvedTint: GlassTint =
          isPro &&
          (dbTint === 'midnight' || dbTint === 'emerald' || dbTint === 'gold')
            ? dbTint
            : isPro
              ? readLocalTint()
              : 'default';

        if (!active) return;
        applyGlassTintAttribute(resolvedTint);
        setState({
          isPro,
          proPlan,
          scansUsedThisWeek: scansUsed,
          scansResetAt: resetAt,
          glassTint: resolvedTint,
        });
      } finally {
        if (active) setIsLoading(false);
      }
    };

    if (user) {
      loadFromSupabase(user);
    } else {
      loadGuest();
    }

    return () => {
      active = false;
    };
  }, [user]);

  const scansRemaining = state.isPro
    ? Number.POSITIVE_INFINITY
    : Math.max(0, FREE_WEEKLY_SCAN_LIMIT - state.scansUsedThisWeek);

  const canScan = state.isPro || state.scansUsedThisWeek < FREE_WEEKLY_SCAN_LIMIT;

  const canCreateRoutine = useCallback(
    (currentRoutineCount: number) => state.isPro || currentRoutineCount < FREE_MAX_ROUTINES,
    [state.isPro]
  );

  const consumeScanQuota = useCallback(async () => {
    if (state.isPro) return;
    const nextCount = state.scansUsedThisWeek + 1;
    const resetAt = state.scansResetAt || new Date().toISOString();

    setState((prev) => ({
      ...prev,
      scansUsedThisWeek: nextCount,
      scansResetAt: resetAt,
    }));

    if (user) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              is_pro: state.isPro,
              pro_plan: state.proPlan,
              scans_used_this_week: nextCount,
              scans_reset_at: resetAt,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
      }
    } else {
      writeLocalScans({ scansUsedThisWeek: nextCount, scansResetAt: resetAt });
    }
  }, [state.isPro, state.proPlan, state.scansResetAt, state.scansUsedThisWeek, user]);

  const setGlassTint = useCallback(
    async (tint: GlassTint) => {
      if (tint !== 'default' && !state.isPro) {
        setPaywallReason('Unlock Midnight Blue, Emerald Glass & Obsidian Gold tints with Pro.');
        setPaywallOpen(true);
        return;
      }

      applyGlassTintAttribute(tint);
      try {
        window.localStorage.setItem(LOCAL_TINT_KEY, tint);
      } catch {
        // Ignore storage errors
      }

      setState((prev) => ({ ...prev, glassTint: tint }));

      if (user) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from('profiles')
            .update({ glass_tint: tint, updated_at: new Date().toISOString() })
            .eq('id', user.id);
        }
      }
    },
    [state.isPro, user]
  );

  const openPaywall = useCallback((reason?: string) => {
    setPaywallReason(reason ?? null);
    setPaywallOpen(true);
  }, []);

  const closePaywall = useCallback(() => {
    setPaywallOpen(false);
    setPaywallReason(null);
  }, []);

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      ...state,
      isLoading,
      scansRemaining,
      canScan,
      canCreateRoutine,
      consumeScanQuota,
      setGlassTint,
      paywallOpen,
      paywallReason,
      openPaywall,
      closePaywall,
    }),
    [
      state,
      isLoading,
      scansRemaining,
      canScan,
      canCreateRoutine,
      consumeScanQuota,
      setGlassTint,
      paywallOpen,
      paywallReason,
      openPaywall,
      closePaywall,
    ]
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}
