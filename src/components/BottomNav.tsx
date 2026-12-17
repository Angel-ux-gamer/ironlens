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

  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed z-40 transition-all ${
        isGlass
          ? 'bottom-3 left-3 right-3 mx-auto max-w-md rounded-3xl'
          : 'bottom-0 left-0 right-0 mx-auto max-w-md'
      } il-bottom-nav`}
      style={{ paddingBottom: isGlass ? '0px' : 'env(safe-area-inset-bottom)' }}
    >
      <div className="relative grid grid-cols-5 items-center px-2 py-2">
        {/* Home */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition ${
            activeTab === 'home' ? 'text-[#2F9D8E]' : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={activeTab === 'home' ? 2.6 : 2} />
          <span>Home</span>
        </button>

        {/* Explore */}
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition ${
            activeTab === 'explore' ? 'text-[#2F9D8E]' : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          <Compass className="h-5 w-5" strokeWidth={activeTab === 'explore' ? 2.6 : 2} />
          <span>Explore</span>
        </button>

        {/* Raised Center AI Camera Scanner Button */}
        <div className="flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={() => onSelectTab('scan')}
            aria-label="AI Camera Scanner"
            className={`-mt-7 flex h-14 w-14 items-center justify-center rounded-full text-white ring-4 ring-white/80 transition active:scale-95 ${
              activeTab === 'scan'
                ? 'bg-[#258578] shadow-[0_8px_22px_rgba(47,157,142,0.45)]'
                : 'bg-[#2F9D8E] shadow-lg hover:bg-[#258578]'
            }`}
          >
            <Camera className="h-6 w-6" strokeWidth={2.4} />
          </button>
          <span
            className={`mt-1.5 text-[10px] font-extrabold ${
              activeTab === 'scan' ? 'text-[#2F9D8E]' : 'text-[#52606D]'
            }`}
          >
            AI Scan
          </span>
        </div>

        {/* My Profiles (Custom Workouts) */}
        <button
          type="button"
          onClick={() => onSelectTab('profiles', 'routines')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition ${
            activeTab === 'profiles' && profilesSubTab === 'routines'
              ? 'text-[#2F9D8E]'
              : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          <UserRound
            className="h-5 w-5"
            strokeWidth={activeTab === 'profiles' && profilesSubTab === 'routines' ? 2.6 : 2}
          />
          <span>Profiles</span>
        </button>

        {/* Settings (inside My Profiles / Settings) */}
        <button
          type="button"
          onClick={() => onSelectTab('profiles', 'settings')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition ${
            activeTab === 'profiles' && profilesSubTab === 'settings'
              ? 'text-[#2F9D8E]'
              : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          <Settings
            className="h-5 w-5"
            strokeWidth={activeTab === 'profiles' && profilesSubTab === 'settings' ? 2.6 : 2}
          />
          <span>Settings</span>
        </button>
      </div>
    </nav>
  );
}
