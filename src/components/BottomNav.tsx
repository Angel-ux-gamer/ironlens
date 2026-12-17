'use client';

import { Camera, Compass, Home, Settings, UserRound } from 'lucide-react';
import type { AppTab } from '@/lib/types';
import { useUiStyle } from '@/lib/ui-style';

interface BottomNavProps {
  activeTab: AppTab;
  profilesSubTab: 'routines' | 'settings';
  onSelectTab: (tab: AppTab, subTab?: 'routines' | 'settings') => void;
}

const NAV_ITEMS = [
  { key: 'home', label: 'Home', tab: 'home' as AppTab, subTab: undefined, icon: Home },
  { key: 'explore', label: 'Explore', tab: 'explore' as AppTab, subTab: undefined, icon: Compass },
  { key: 'scan', label: 'AI Scan', tab: 'scan' as AppTab, subTab: undefined, icon: Camera },
  {
    key: 'profiles',
    label: 'Profiles',
    tab: 'profiles' as AppTab,
    subTab: 'routines' as const,
    icon: UserRound,
  },
  {
    key: 'settings',
    label: 'Settings',
    tab: 'profiles' as AppTab,
    subTab: 'settings' as const,
    icon: Settings,
  },
] as const;

export function BottomNav({ activeTab, profilesSubTab, onSelectTab }: BottomNavProps) {
  const { uiStyle } = useUiStyle();
  const isGlass = uiStyle === 'glass';

  const activeIndex =
    activeTab === 'home'
      ? 0
      : activeTab === 'explore'
        ? 1
        : activeTab === 'scan'
          ? 2
          : profilesSubTab === 'settings'
            ? 4
            : 3;

  return (
    <div
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md px-3"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      {isGlass ? (
        /* Glass UI: Dark Floating Pill Track + Oversized Sliding Liquid-Glass Active Lens */
        <nav
          aria-label="Primary navigation"
          className="il-dark-dock pointer-events-auto relative rounded-full border border-white/10 px-1.5 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
        >
          <div className="relative grid grid-cols-5 items-center">
            {/* Oversized Sliding Liquid-Glass Droplet Lens */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2.5 -top-2.5 left-0 z-10 w-1/5 px-0.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            >
              <div className="il-glass-lens h-full w-full rounded-full border border-white/30 shadow-[inset_0_2px_2px_rgba(255,255,255,0.55),inset_0_-2px_2px_rgba(255,255,255,0.25),0_8px_24px_rgba(0,0,0,0.35)]" />
            </div>

            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectTab(item.tab, item.subTab)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative z-20 flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200 focus:outline-none ${
                    isActive ? 'text-white' : 'text-white/45 hover:text-white/80 focus-visible:text-white/80'
                  }`}
                >
                  <Icon
                    className={`transition-transform duration-300 ${
                      isActive ? 'h-5 w-5 scale-105' : 'h-5 w-5'
                    }`}
                    strokeWidth={isActive ? 2.4 : 2}
                  />
                  {isActive ? (
                    <span className="text-[10px] font-medium leading-tight tracking-tight text-white">
                      {item.label}
                    </span>
                  ) : (
                    <span className="max-h-0 overflow-hidden text-[9px] font-medium leading-tight opacity-0 transition-all duration-200 group-hover:max-h-4 group-hover:opacity-100 group-focus-visible:max-h-4 group-focus-visible:opacity-100">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      ) : (
        /* Solid UI: Crisp Flat Solid-Dark Pill Bar (Zero Blur, No Oversized Lens) */
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto relative rounded-full border border-[#242A35] bg-[#141820] px-1.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
        >
          <div className="relative grid grid-cols-5 items-center">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectTab(item.tab, item.subTab)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-bold transition ${
                    isActive
                      ? 'bg-[#242A35] text-white'
                      : 'text-[#64748B] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
