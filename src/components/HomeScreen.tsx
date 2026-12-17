'use client';

import { useMemo, useState } from 'react';
import {
  Camera,
  Dumbbell,
  Flame,
  Layers,
  ListChecks,
  LogIn,
  Play,
  Square,
  TrendingUp,
} from 'lucide-react';
import type { AppTab, UserPreferences, WorkoutLog, WorkoutProfile } from '@/lib/types';
import { useUiStyle } from '@/lib/ui-style';

interface HomeScreenProps {
  userName: string | null;
  isAuthenticated: boolean;
  isLoadingData: boolean;
  profiles: WorkoutProfile[];
  logs: WorkoutLog[];
  preferences: UserPreferences;
  onNavigate: (tab: AppTab, subTab?: 'routines' | 'settings') => void;
  onOpenCardioModal: () => void;
  onStartRoutine: (profile: WorkoutProfile) => void;
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen({
  userName,
  isAuthenticated,
  isLoadingData,
  profiles,
  logs,
  preferences,
  onNavigate,
  onOpenCardioModal,
  onStartRoutine,
}: HomeScreenProps) {
  const { uiStyle, toggleUiStyle } = useUiStyle();
  const [selectedDayIdx, setSelectedDayIdx] = useState(6);
  const [showRoutinePicker, setShowRoutinePicker] = useState(false);

  const todayKey = getLocalDateKey(new Date());

  const todayStats = useMemo(() => {
    const todaysLogs = logs.filter((log) => getLocalDateKey(new Date(log.completedAt)) === todayKey);
    const minutes = todaysLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
    const calories = todaysLogs.reduce((sum, l) => sum + l.caloriesBurned, 0);
    const cardioMinutes = todaysLogs
      .filter((l) => l.logType === 'cardio')
      .reduce((sum, l) => sum + l.durationMinutes, 0);

    const calGoal = Math.max(100, preferences.dailyCalorieGoal || 450);
    const minGoal = Math.max(15, preferences.dailyMinutesGoal || 45);
    const calPct = Math.min(1, calories / calGoal);
    const minPct = Math.min(1, minutes / minGoal);
    const completionPct =
      todaysLogs.length === 0 ? 0 : Math.min(100, Math.round(((calPct + minPct) / 2) * 100));

    return {
      workoutsCount: todaysLogs.length,
      minutes,
      calories,
      cardioMinutes,
      completionPct,
    };
  }, [logs, preferences.dailyCalorieGoal, preferences.dailyMinutesGoal, todayKey]);

  const weeklyDays = useMemo(() => {
    const result: {
      dateKey: string;
      label: string;
      minutes: number;
      calories: number;
      cardioMinutes: number;
    }[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = getLocalDateKey(d);
      const dayLogs = logs.filter((l) => getLocalDateKey(new Date(l.completedAt)) === key);
      result.push({
        dateKey: key,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3),
        minutes: dayLogs.reduce((s, l) => s + l.durationMinutes, 0),
        calories: dayLogs.reduce((s, l) => s + l.caloriesBurned, 0),
        cardioMinutes: dayLogs
          .filter((l) => l.logType === 'cardio')
          .reduce((s, l) => s + l.durationMinutes, 0),
      });
    }
    return result;
  }, [logs]);

  const maxWeeklyMinutes = Math.max(45, ...weeklyDays.map((d) => d.minutes));
  const selectedDay = weeklyDays[selectedDayIdx] ?? weeklyDays[6];

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - todayStats.completionPct / 100);
  const firstName = userName?.trim().split(' ')[0] || null;

  return (
    <div className="space-y-4">
      {/* Top Header with Quick UI Switcher */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-teal-300/30 bg-teal-400/20 text-teal-200 shadow-sm">
            <Dumbbell className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC]">IronLens</span>
            <p className="text-[11px] font-semibold text-[#94A3B8]">
              {uiStyle === 'glass' ? 'Glass UI' : 'Solid UI'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick-Switch Icon for Glass | Solid */}
          <button
            type="button"
            onClick={toggleUiStyle}
            aria-label={uiStyle === 'glass' ? 'Switch to Solid UI' : 'Switch to Glass UI'}
            title={uiStyle === 'glass' ? 'Switch to Solid UI' : 'Switch to Glass UI'}
            className="il-pill flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#F8FAFC] active:scale-95"
          >
            {uiStyle === 'glass' ? (
              <>
                <Layers className="h-4 w-4 text-teal-300" strokeWidth={2.2} />
                <span>Glass</span>
              </>
            ) : (
              <>
                <Square className="h-4 w-4 text-teal-300" strokeWidth={2.2} />
                <span>Solid</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profiles', 'routines')}
            className="il-pill flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#F8FAFC] active:scale-95"
          >
            {isAuthenticated ? (
              <>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-[#0B0D10]">
                  {(firstName?.[0] || 'U').toUpperCase()}
                </span>
                <span className="max-w-[76px] truncate">{firstName || 'Profile'}</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 text-teal-300" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Greeting */}
      <section className="px-0.5">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
          {getGreetingPrefix()}
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
          {isAuthenticated && firstName ? `Welcome back, ${firstName}` : 'Ready to train smart'}
        </h1>
        {!isAuthenticated && (
          <p className="mt-1 text-xs font-medium text-[#94A3B8]">
            <button
              type="button"
              onClick={() => onNavigate('profiles', 'routines')}
              className="font-bold text-teal-300 underline underline-offset-2"
            >
              Sign in with Supabase
            </button>{' '}
            to sync your workouts, cardio logs, and custom profiles.
          </p>
        )}
      </section>

      {/* Today's Progress Card */}
      <section aria-label="Today's Progress" className="glass-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                Today&apos;s Progress
              </span>
              {isLoadingData && (
                <span className="rounded-full border border-teal-300/25 bg-teal-400/15 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                  Syncing…
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <div className="il-card-subtle px-2 py-2.5 text-center">
                <p className="truncate text-[10px] font-semibold text-[#64748B]">Sessions</p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#F8FAFC]">
                  {todayStats.workoutsCount}
                </p>
              </div>
              <div className="il-card-subtle px-2 py-2.5 text-center">
                <p className="truncate text-[10px] font-semibold text-[#64748B]">Minutes</p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-teal-300">
                  {todayStats.minutes}
                </p>
              </div>
              <div className="il-card-subtle px-2 py-2.5 text-center">
                <p className="truncate text-[10px] font-semibold text-[#64748B]">Calories</p>
                <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#F39C6B]">
                  {todayStats.calories}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs font-medium text-[#94A3B8]">
              Goal: {preferences.dailyMinutesGoal} min ·{' '}
              <span className="font-bold text-[#F39C6B]">
                {preferences.dailyCalorieGoal} kcal
              </span>
            </p>
          </div>

          {/* Teal Circular Completion Ring */}
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="9"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold tabular-nums text-[#F8FAFC]">
                {todayStats.completionPct}%
              </span>
              <span className="text-[9px] font-bold text-[#94A3B8]">Daily Goal</span>
            </div>
          </div>
        </div>
      </section>

      {/* Weekly Activity Bar Chart Card */}
      <section aria-label="Weekly Activity" className="glass-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
              <TrendingUp className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#F8FAFC]">Weekly Activity</h2>
              <p className="text-[11px] font-semibold text-[#94A3B8]">
                {selectedDay.label}: {selectedDay.minutes} min ·{' '}
                <span className="text-[#F39C6B]">{selectedDay.calories} kcal</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[10px] font-bold text-[#94A3B8]">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-teal-400" />
              Strength
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#F39C6B]" />
              Cardio
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 items-end gap-2 pt-2">
          {weeklyDays.map((day, idx) => {
            const totalHeightPct =
              day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxWeeklyMinutes) * 100)) : 8;
            const cardioSharePct =
              day.minutes > 0 ? Math.round((day.cardioMinutes / day.minutes) * 100) : 0;
            const isSelected = idx === selectedDayIdx;

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className="flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <div className="flex h-24 w-full items-end justify-center">
                  <div
                    className={`relative w-6 overflow-hidden rounded-full transition-all ${
                      day.minutes === 0
                        ? 'bg-white/10'
                        : isSelected
                          ? 'ring-2 ring-teal-300/60'
                          : ''
                    }`}
                    style={{ height: `${totalHeightPct}%` }}
                  >
                    {day.minutes > 0 && (
                      <>
                        <div className="absolute inset-0 bg-[#2F9D8E]" />
                        {cardioSharePct > 0 && (
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-[#F39C6B]"
                            style={{ height: `${cardioSharePct}%` }}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    isSelected ? 'text-teal-300' : 'text-[#64748B]'
                  }`}
                >
                  {day.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2x2 Quick Actions Grid */}
      <section aria-label="Quick Actions">
        <h2 className="mb-2.5 px-0.5 text-sm font-extrabold text-[#F8FAFC]">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (profiles.length > 0) {
                setShowRoutinePicker((prev) => !prev);
              } else {
                onNavigate('explore');
              }
            }}
            className="glass-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#0B0D10] shadow-sm">
              <Play className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#F8FAFC]">Start Workout</p>
              <p className="text-[11px] font-semibold text-[#94A3B8]">
                {profiles.length > 0 ? `${profiles.length} saved routines` : 'Browse library'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="glass-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-teal-300/30 bg-teal-400/20 text-teal-200 shadow-sm">
              <Camera className="h-5 w-5" strokeWidth={2.3} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#F8FAFC]">Scan Equipment</p>
              <p className="text-[11px] font-semibold text-[#94A3B8]">AI Vision guide</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenCardioModal}
            className="glass-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F39C6B]/35 bg-[#F39C6B]/20 text-[#F39C6B] shadow-sm">
              <Flame className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#F8FAFC]">Cardio Log</p>
              <p className="text-[11px] font-semibold text-[#94A3B8]">Run, cycle &amp; burn</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profiles', 'routines')}
            className="glass-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#F8FAFC]">
              <ListChecks className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#F8FAFC]">My Routines</p>
              <p className="text-[11px] font-semibold text-[#94A3B8]">Custom profiles</p>
            </div>
          </button>
        </div>
      </section>

      {/* Optional quick routine launcher when user has saved profiles */}
      {showRoutinePicker && profiles.length > 0 && (
        <section className="glass-card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
              Choose a Saved Routine
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-xs font-bold text-[#94A3B8] underline"
            >
              Or browse Explore
            </button>
          </div>
          <div className="space-y-2">
            {profiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  setShowRoutinePicker(false);
                  onStartRoutine(profile);
                }}
                className="il-card-subtle flex w-full items-center justify-between px-3.5 py-3 text-left"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#F8FAFC]">{profile.name}</p>
                  <p className="text-[11px] font-semibold text-[#94A3B8]">
                    {profile.focusArea} · {profile.exercises.length} exercises
                  </p>
                </div>
                <span className="il-btn-primary px-3.5 py-1.5 text-xs">Start</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
