'use client';

import { Camera, Compass, Home, Settings, UserRound } from 'lucide-react';
import type { AppTab } from '@/lib/types';
import { useUiStyle } from '@/lib/ui-style';

interface BottomNavProps {
  activeTab: AppTab;
  profilesSubTab: 'routines' | 'settings';
  onSelectTab: (tab: AppTab, subTab?: 'routines' | 'settings') => void;
}

export function BottomNav({ activeTab, profilesSubTab, onSelectTab }: BottomNavProps) {
  const { uiStyle } = useUiStyle();
  const isGlass = uiStyle === 'glass';

  const isHome = activeTab === 'home';
  const isExplore = activeTab === 'explore';
  const isScan = activeTab === 'scan';
  const isProfiles = activeTab === 'profiles' && profilesSubTab === 'routines';
  const isSettings = activeTab === 'profiles' && profilesSubTab === 'settings';

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md">
      <nav
        aria-label="Primary navigation"
        className={`pointer-events-auto transition-all ${
          isGlass ? 'mx-3 mb-3 rounded-full' : 'w-full'
        } il-bottom-nav`}
        style={{ paddingBottom: isGlass ? '0px' : 'env(safe-area-inset-bottom)' }}
      >
        <div className="relative grid grid-cols-5 items-center px-2 py-1.5">
          {/* Home */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold transition ${
              isHome
                ? 'il-active-tab-pill text-[#2F9D8E]'
                : 'text-[#475569] hover:text-[#141A21]'
            }`}
          >
            <Home className="h-5 w-5" strokeWidth={isHome ? 2.6 : 2.1} />
            <span>Home</span>
          </button>

          {/* Explore */}
          <button
            type="button"
            onClick={() => onSelectTab('explore')}
            className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold transition ${
              isExplore
                ? 'il-active-tab-pill text-[#2F9D8E]'
                : 'text-[#475569] hover:text-[#141A21]'
            }`}
          >
            <Compass className="h-5 w-5" strokeWidth={isExplore ? 2.6 : 2.1} />
            <span>Explore</span>
          </button>

          {/* Raised Center AI Camera Scanner Button */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={() => onSelectTab('scan')}
              aria-label="AI Camera Scanner"
              className={`-mt-7 flex h-14 w-14 items-center justify-center rounded-full text-white ring-4 ring-white/80 transition active:scale-95 ${
                isScan
                  ? 'bg-[#258578] shadow-[0_8px_24px_rgba(47,157,142,0.48)]'
                  : 'bg-[#2F9D8E] shadow-lg hover:bg-[#258578]'
              }`}
            >
              <Camera className="h-6 w-6" strokeWidth={2.4} />
            </button>
            <span
              className={`mt-1 text-[10px] font-extrabold ${
                isScan ? 'text-[#2F9D8E]' : 'text-[#475569]'
              }`}
            >
              AI Scan
            </span>
          </div>

          {/* My Profiles (Custom Workouts) */}
          <button
            type="button"
            onClick={() => onSelectTab('profiles', 'routines')}
            className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold transition ${
              isProfiles
                ? 'il-active-tab-pill text-[#2F9D8E]'
                : 'text-[#475569] hover:text-[#141A21]'
            }`}
          >
            <UserRound className="h-5 w-5" strokeWidth={isProfiles ? 2.6 : 2.1} />
            <span>Profiles</span>
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => onSelectTab('profiles', 'settings')}
            className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold transition ${
              isSettings
                ? 'il-active-tab-pill text-[#2F9D8E]'
                : 'text-[#475569] hover:text-[#141A21]'
            }`}
          >
            <Settings className="h-5 w-5" strokeWidth={isSettings ? 2.6 : 2.1} />
            <span>Settings</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
