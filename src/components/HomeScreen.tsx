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

  const maxWeeklyMinutes = Math.max(
    45,
    ...weeklyDays.map((d) => d.minutes)
  );

  const selectedDay = weeklyDays[selectedDayIdx] ?? weeklyDays[6];

  // SVG Ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - todayStats.completionPct / 100);

  const firstName = userName?.trim().split(' ')[0] || null;

  return (
    <div className="space-y-4">
      {/* Top Header with Quick UI Switcher */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2F9D8E] text-white shadow-sm">
            <Dumbbell className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#1F2933]">IronLens</span>
            <p className="text-[11px] font-semibold text-[#52606D]">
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
            className="il-card flex h-11 items-center gap-1.5 px-3 text-xs font-extrabold text-[#1F2933] active:scale-95"
          >
            {uiStyle === 'glass' ? (
              <>
                <Layers className="h-4 w-4 text-[#2F9D8E]" strokeWidth={2.3} />
                <span>Glass</span>
              </>
            ) : (
              <>
                <Square className="h-4 w-4 text-[#2F9D8E]" strokeWidth={2.3} />
                <span>Solid</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profiles', 'routines')}
            className="il-card flex h-11 items-center gap-1.5 px-3 text-xs font-extrabold text-[#1F2933] active:scale-95"
          >
            {isAuthenticated ? (
              <>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F9D8E] text-[11px] font-extrabold text-white">
                  {(firstName?.[0] || 'U').toUpperCase()}
                </span>
                <span className="max-w-[76px] truncate">{firstName || 'Profile'}</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4 text-[#2F9D8E]" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Greeting */}
      <section className="px-0.5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2F9D8E]">
          {getGreetingPrefix()}
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1F2933]">
          {isAuthenticated && firstName ? `Welcome back, ${firstName}` : 'Ready to train smart'}
        </h1>
        {!isAuthenticated && (
          <p className="mt-1 text-xs font-medium text-[#52606D]">
            <button
              type="button"
              onClick={() => onNavigate('profiles', 'routines')}
              className="font-bold text-[#2F9D8E] underline underline-offset-2"
            >
              Sign in with Supabase
            </button>{' '}
            to sync your workouts, cardio logs, and custom profiles.
          </p>
        )}
      </section>

      {/* Today's Progress Card */}
      <section aria-label="Today's Progress" className="il-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#52606D]">
                Today&apos;s Progress
              </span>
              {isLoadingData && (
                <span className="rounded-full bg-[#2F9D8E]/15 px-2 py-0.5 text-[10px] font-bold text-[#2F9D8E]">
                  Syncing…
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="il-card-subtle p-2.5">
                <p className="text-[11px] font-semibold text-[#52606D]">Sessions</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#1F2933]">
                  {todayStats.workoutsCount}
                </p>
              </div>
              <div className="il-card-subtle p-2.5">
                <p className="text-[11px] font-semibold text-[#52606D]">Minutes</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#2F9D8E]">
                  {todayStats.minutes}
                </p>
              </div>
              <div className="il-card-subtle p-2.5">
                <p className="text-[11px] font-semibold text-[#52606D]">Calories</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#F39C6B]">
                  {todayStats.calories}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs font-medium text-[#52606D]">
              Goal: {preferences.dailyMinutesGoal} min ·{' '}
              <span className="font-bold text-[#F39C6B]">
                {preferences.dailyCalorieGoal} kcal
              </span>
            </p>
          </div>

          {/* Teal Circular Completion Ring */}
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 108 108" aria-hidden="true">
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="rgba(47, 157, 142, 0.16)"
                strokeWidth="10"
              />
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="#2F9D8E"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-extrabold tabular-nums text-[#1F2933]">
                {todayStats.completionPct}%
              </span>
              <span className="text-[10px] font-bold text-[#52606D]">Daily Goal</span>
            </div>
          </div>
        </div>
      </section>

      {/* Weekly Activity Bar Chart Card */}
      <section aria-label="Weekly Activity" className="il-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2F9D8E]/15 text-[#2F9D8E]">
              <TrendingUp className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1F2933]">Weekly Activity</h2>
              <p className="text-[11px] font-semibold text-[#52606D]">
                {selectedDay.label}: {selectedDay.minutes} min ·{' '}
                <span className="text-[#F39C6B]">{selectedDay.calories} kcal</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-bold text-[#52606D]">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#2F9D8E]" />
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
                        ? 'bg-slate-300/45'
                        : isSelected
                          ? 'ring-2 ring-[#2F9D8E]/40'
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
                    isSelected ? 'text-[#2F9D8E]' : 'text-[#52606D]'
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
        <h2 className="mb-2.5 px-0.5 text-sm font-extrabold text-[#1F2933]">Quick Actions</h2>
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
            className="il-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2F9D8E] text-white shadow-sm">
              <Play className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1F2933]">Start Workout</p>
              <p className="text-[11px] font-semibold text-[#52606D]">
                {profiles.length > 0 ? `${profiles.length} saved routines` : 'Browse library'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="il-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1F2933] text-white shadow-sm">
              <Camera className="h-5 w-5" strokeWidth={2.3} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1F2933]">Scan Equipment</p>
              <p className="text-[11px] font-semibold text-[#52606D]">AI Vision guide</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenCardioModal}
            className="il-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F39C6B] text-white shadow-sm">
              <Flame className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1F2933]">Cardio Log</p>
              <p className="text-[11px] font-semibold text-[#52606D]">Run, cycle &amp; burn</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profiles', 'routines')}
            className="il-card flex min-h-[104px] flex-col justify-between p-4 text-left transition active:scale-98"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2F9D8E]/15 text-[#2F9D8E]">
              <ListChecks className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1F2933]">My Routines</p>
              <p className="text-[11px] font-semibold text-[#52606D]">Custom profiles</p>
            </div>
          </button>
        </div>
      </section>

      {/* Optional quick routine launcher when user has saved profiles */}
      {showRoutinePicker && profiles.length > 0 && (
        <section className="il-card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2F9D8E]">
              Choose a Saved Routine
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-xs font-bold text-[#52606D] underline"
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
                  <p className="text-sm font-extrabold text-[#1F2933]">{profile.name}</p>
                  <p className="text-[11px] font-semibold text-[#52606D]">
                    {profile.focusArea} · {profile.exercises.length} exercises
                  </p>
                </div>
                <span className="rounded-full bg-[#2F9D8E] px-3 py-1 text-xs font-extrabold text-white">
                  Start
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
