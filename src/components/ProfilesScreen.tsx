'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Edit3,
  Flame,
  Layers,
  Loader2,
  LogOut,
  Play,
  Plus,
  ShieldCheck,
  Smartphone,
  Square,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  ExerciseDbItem,
  UserPreferences,
  WorkoutLog,
  WorkoutProfile,
  WorkoutProfileExercise,
} from '@/lib/types';
import { formatLabel } from '@/lib/exercise-db';
import { useUiStyle } from '@/lib/ui-style';
import { SupabaseAuthCard } from './SupabaseAuthCard';

interface ProfilesScreenProps {
  exercisesDb: ExerciseDbItem[];
  subTab: 'routines' | 'settings';
  onChangeSubTab: (next: 'routines' | 'settings') => void;
  isAuthenticated: boolean;
  userEmail: string | null;
  userName: string | null;
  profiles: WorkoutProfile[];
  logs: WorkoutLog[];
  preferences: UserPreferences;
  onSignOut: () => Promise<void>;
  onCreateProfile: (params: {
    name: string;
    focusArea: string;
    description?: string;
    color: string;
    estimatedMinutes: number;
  }) => Promise<void>;
  onUpdateProfile: (params: {
    profileId: string;
    name: string;
    focusArea: string;
    description?: string;
    color: string;
    estimatedMinutes: number;
  }) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
  onAddExercise: (params: {
    profileId: string;
    exerciseName: string;
    category: string;
    equipment: string;
    sets: number;
    reps: string;
    restNotes?: string;
    source: 'library' | 'custom';
  }) => Promise<void>;
  onUpdateExercise: (params: {
    exerciseId: string;
    exerciseName: string;
    sets: number;
    reps: string;
    restNotes?: string;
    equipment: string;
  }) => Promise<void>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
  onStartRoutine: (profile: WorkoutProfile) => void;
  onUpdatePreferences: (patch: Partial<Omit<UserPreferences, 'userId'>>) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  onGoToScanner: () => void;
  onGoToExplore: () => void;
}

const PROFILE_COLORS = ['#2F9D8E', '#F39C6B', '#1F2933', '#3E5C76'];

export function ProfilesScreen({
  exercisesDb,
  subTab,
  onChangeSubTab,
  isAuthenticated,
  userEmail,
  userName,
  profiles,
  logs,
  preferences,
  onSignOut,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onStartRoutine,
  onUpdatePreferences,
  onDeleteLog,
  onGoToScanner,
  onGoToExplore,
}: ProfilesScreenProps) {
  const { uiStyle, setUiStyle } = useUiStyle();

  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(null);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<WorkoutProfile | null>(null);

  const [profileName, setProfileName] = useState('');
  const [focusArea, setFocusArea] = useState('Strength');
  const [profileDesc, setProfileDesc] = useState('');
  const [profileColor, setProfileColor] = useState(PROFILE_COLORS[0]);
  const [estimatedMin, setEstimatedMin] = useState(35);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Add / Edit Exercise Modal State
  const [exerciseTargetProfileId, setExerciseTargetProfileId] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<WorkoutProfileExercise | null>(null);
  const [exName, setExName] = useState('');
  const [exCategory, setExCategory] = useState('Strength');
  const [exEquipment, setExEquipment] = useState('Dumbbells');
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState('10-12');
  const [exNotes, setExNotes] = useState('');
  const [exSource, setExSource] = useState<'library' | 'custom'>('custom');
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [isSavingExercise, setIsSavingExercise] = useState(false);

  const filteredLibraryItems = exercisesDb
    .filter((item) => {
      const q = librarySearch.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q) ||
        item.primaryMuscles.some((m) => m.includes(q))
      );
    })
    .slice(0, 30);

  // Goals state in Settings
  const [calGoal, setCalGoal] = useState(preferences.dailyCalorieGoal);
  const [minGoal, setMinGoal] = useState(preferences.dailyMinutesGoal);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [prefsFeedback, setPrefsFeedback] = useState<string | null>(null);

  const openNewProfileModal = () => {
    setEditingProfile(null);
    setProfileName('');
    setFocusArea('Strength');
    setProfileDesc('');
    setProfileColor(PROFILE_COLORS[0]);
    setEstimatedMin(35);
    setShowProfileForm(true);
  };

  const openEditProfileModal = (profile: WorkoutProfile) => {
    setEditingProfile(profile);
    setProfileName(profile.name);
    setFocusArea(profile.focusArea);
    setProfileDesc(profile.description ?? '');
    setProfileColor(profile.color);
    setEstimatedMin(profile.estimatedMinutes);
    setShowProfileForm(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    setIsSavingProfile(true);
    try {
      if (editingProfile) {
        await onUpdateProfile({
          profileId: editingProfile.id,
          name: profileName,
          focusArea,
          description: profileDesc,
          color: profileColor,
          estimatedMinutes: estimatedMin,
        });
      } else {
        await onCreateProfile({
          name: profileName,
          focusArea,
          description: profileDesc,
          color: profileColor,
          estimatedMinutes: estimatedMin,
        });
      }
      setShowProfileForm(false);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const openAddExerciseModal = (profileId: string) => {
    setExerciseTargetProfileId(profileId);
    setEditingExercise(null);
    setExName('');
    setExCategory('Strength');
    setExEquipment('Dumbbells');
    setExSets(3);
    setExReps('10-12');
    setExNotes('');
    setExSource('custom');
    setShowLibraryPicker(false);
  };

  const openEditExerciseModal = (exercise: WorkoutProfileExercise) => {
    setExerciseTargetProfileId(exercise.profileId);
    setEditingExercise(exercise);
    setExName(exercise.exerciseName);
    setExCategory(exercise.category);
    setExEquipment(exercise.equipment);
    setExSets(exercise.sets);
    setExReps(exercise.reps);
    setExNotes(exercise.restNotes ?? '');
    setShowLibraryPicker(false);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim() || !exerciseTargetProfileId) return;
    setIsSavingExercise(true);
    try {
      if (editingExercise) {
        await onUpdateExercise({
          exerciseId: editingExercise.id,
          exerciseName: exName,
          sets: exSets,
          reps: exReps,
          restNotes: exNotes,
          equipment: exEquipment,
        });
      } else {
        await onAddExercise({
          profileId: exerciseTargetProfileId,
          exerciseName: exName,
          category: exCategory,
          equipment: exEquipment,
          sets: exSets,
          reps: exReps,
          restNotes: exNotes,
          source: exSource,
        });
      }
      setExerciseTargetProfileId(null);
      setEditingExercise(null);
    } finally {
      setIsSavingExercise(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrefs(true);
    setPrefsFeedback(null);
    try {
      await onUpdatePreferences({
        dailyCalorieGoal: Math.max(100, calGoal || 450),
        dailyMinutesGoal: Math.max(15, minGoal || 45),
        uiStyle,
      });
      setPrefsFeedback('Goals synced to your Supabase account.');
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleSwitchUiStyle = (next: 'glass' | 'solid') => {
    setUiStyle(next);
    if (isAuthenticated) {
      onUpdatePreferences({ uiStyle: next }).catch(() => {});
    }
  };

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#2F9D8E]">
          Cloud Synced Workspace
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2933]">
          My Profiles &amp; Settings
        </h1>
      </header>

      {/* Segmented Switcher: Custom Workouts | Settings */}
      <div className="il-card grid grid-cols-2 gap-1.5 p-1.5">
        <button
          type="button"
          onClick={() => onChangeSubTab('routines')}
          className={`min-h-[44px] rounded-2xl text-xs font-extrabold transition ${
            subTab === 'routines'
              ? 'bg-[#2F9D8E] text-white shadow-sm'
              : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          Custom Workouts
        </button>
        <button
          type="button"
          onClick={() => onChangeSubTab('settings')}
          className={`min-h-[44px] rounded-2xl text-xs font-extrabold transition ${
            subTab === 'settings'
              ? 'bg-[#2F9D8E] text-white shadow-sm'
              : 'text-[#52606D] hover:text-[#1F2933]'
          }`}
        >
          Settings &amp; Logs
        </button>
      </div>

      {subTab === 'settings' ? (
        <div className="space-y-4">
          {/* Dual UI System (Glass | Solid) */}
          <section className="il-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#1F2933]">Interface Style</h2>
                <p className="text-xs font-medium text-[#52606D]">
                  Switch between translucent Glass UI and zero-blur Solid UI.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSwitchUiStyle('glass')}
                className={`flex min-h-[60px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
                  uiStyle === 'glass'
                    ? 'border-[#2F9D8E] bg-[#2F9D8E] text-white shadow-sm'
                    : 'border-slate-200 bg-white/70 text-[#1F2933]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Layers className="h-4 w-4" />
                  <span>Glass</span>
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    uiStyle === 'glass' ? 'text-white/85' : 'text-[#52606D]'
                  }`}
                >
                  Pastel + Frosted blur
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchUiStyle('solid')}
                className={`flex min-h-[60px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
                  uiStyle === 'solid'
                    ? 'border-[#2F9D8E] bg-[#2F9D8E] text-white shadow-sm'
                    : 'border-slate-200 bg-white/70 text-[#1F2933]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Square className="h-4 w-4" />
                  <span>Solid</span>
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    uiStyle === 'solid' ? 'text-white/85' : 'text-[#52606D]'
                  }`}
                >
                  Crisp flat &amp; fast
                </span>
              </button>
            </div>
          </section>

          {/* Supabase Account Card */}
          {isAuthenticated ? (
            <section className="il-card p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2F9D8E]/15 text-[#2F9D8E]">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#1F2933]">
                      {userName || 'IronLens Member'}
                    </p>
                    <p className="truncate text-xs font-medium text-[#52606D]">{userEmail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-red-50 px-3 text-xs font-extrabold text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Daily Goals Form */}
              <form onSubmit={handleSavePreferences} className="mt-5 space-y-3 border-t border-slate-200/70 pt-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#52606D]">
                  Daily Progress Targets
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                      Active Minutes
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={300}
                      value={minGoal}
                      onChange={(e) => setMinGoal(Number(e.target.value) || 45)}
                      className="il-input min-h-[44px] w-full px-3 text-sm font-extrabold tabular-nums text-[#2F9D8E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                      Calories (kcal)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={3000}
                      value={calGoal}
                      onChange={(e) => setCalGoal(Number(e.target.value) || 450)}
                      className="il-input min-h-[44px] w-full px-3 text-sm font-extrabold tabular-nums text-[#F39C6B]"
                    />
                  </div>
                </div>
                {prefsFeedback && (
                  <p className="text-xs font-bold text-[#2F9D8E]">{prefsFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={isSavingPrefs}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-[#2F9D8E] text-xs font-extrabold text-white"
                >
                  {isSavingPrefs ? 'Saving Goals...' : 'Save Daily Goals'}
                </button>
              </form>
            </section>
          ) : (
            <SupabaseAuthCard
              title="Sign in to sync settings"
              subtitle="Save your daily targets, workout logs, and custom routines to Supabase."
            />
          )}

          {/* Recent Activity Logs */}
          {isAuthenticated && (
            <section className="il-card p-5">
              <h2 className="mb-3 text-sm font-extrabold text-[#1F2933]">
                Recent Activity Logs ({logs.length})
              </h2>
              {logs.length === 0 ? (
                <p className="text-xs font-medium text-[#52606D]">
                  No completed workouts or cardio logs yet. Start a workout or log cardio from Home!
                </p>
              ) : (
                <div className="space-y-2">
                  {logs.slice(0, 10).map((log) => (
                    <div
                      key={log.id}
                      className="il-card-subtle flex items-center justify-between gap-2 px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {log.logType === 'cardio' ? (
                            <Flame className="h-3.5 w-3.5 shrink-0 text-[#F39C6B]" />
                          ) : (
                            <Dumbbell className="h-3.5 w-3.5 shrink-0 text-[#2F9D8E]" />
                          )}
                          <p className="truncate text-sm font-extrabold text-[#1F2933]">
                            {log.title}
                          </p>
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#52606D]">
                          {log.durationMinutes} min · {log.caloriesBurned} kcal ·{' '}
                          {new Date(log.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        aria-label={`Delete ${log.title}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#52606D] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PWA / Privacy Footer */}
          <section className="il-card p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2F9D8E]/15 text-[#2F9D8E]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1F2933]">Install IronLens App</h2>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[#52606D]">
                  Configured as a standalone PWA ready for Vercel HTTPS hosting and Android APK
                  packaging via PWABuilder.
                </p>
                <Link
                  href="/privacy"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-[#2F9D8E] underline underline-offset-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Privacy Policy
                </Link>
              </div>
            </div>
          </section>
        </div>
      ) : !isAuthenticated ? (
        /* Protected by Supabase Auth */
        <SupabaseAuthCard />
      ) : (
        /* Authenticated Custom Workout Profiles / Routines */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#1F2933]">
                Your Workout Profiles ({profiles.length})
              </h2>
              <p className="text-xs font-medium text-[#52606D]">
                Custom routines saved directly to your Supabase account.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProfileModal}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#2F9D8E] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>New Routine</span>
            </button>
          </div>

          {profiles.length === 0 ? (
            <div className="il-card p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2F9D8E]/15 text-[#2F9D8E]">
                <Dumbbell className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-extrabold text-[#1F2933]">
                No custom workout profiles yet
              </h3>
              <p className="mt-1 text-xs font-medium text-[#52606D]">
                Build your first routine (like &ldquo;Push Day&rdquo; or &ldquo;Quick Cardio&rdquo;)
                or scan gym equipment to add exercises.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={openNewProfileModal}
                  className="min-h-[44px] rounded-full bg-[#2F9D8E] px-4 text-xs font-extrabold text-white"
                >
                  + Create Routine
                </button>
                <button
                  type="button"
                  onClick={onGoToScanner}
                  className="il-card-subtle min-h-[44px] px-4 text-xs font-extrabold text-[#1F2933]"
                >
                  Scan Equipment
                </button>
                <button
                  type="button"
                  onClick={onGoToExplore}
                  className="il-card-subtle min-h-[44px] px-4 text-xs font-extrabold text-[#1F2933]"
                >
                  Browse Library
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map((profile) => {
                const isExpanded = expandedProfileId === profile.id;
                return (
                  <div key={profile.id} className="il-card overflow-hidden">
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedProfileId(isExpanded ? null : profile.id)
                          }
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: profile.color || '#2F9D8E' }}
                            />
                            <h3 className="truncate text-base font-extrabold text-[#1F2933]">
                              {profile.name}
                            </h3>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#52606D]">
                            {profile.focusArea} · {profile.estimatedMinutes} min ·{' '}
                            {profile.exercises.length} exercises
                          </p>
                          {profile.description && (
                            <p className="mt-1 text-xs font-medium text-[#52606D]">
                              {profile.description}
                            </p>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditProfileModal(profile)}
                            aria-label={`Edit ${profile.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#52606D] hover:bg-black/5"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(profile.id)}
                            aria-label={`Delete ${profile.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#52606D] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedProfileId(isExpanded ? null : profile.id)
                            }
                            aria-label={isExpanded ? 'Collapse routine' : 'Expand routine'}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#1F2933]"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          disabled={profile.exercises.length === 0}
                          onClick={() => onStartRoutine(profile)}
                          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#2F9D8E] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578] disabled:opacity-45"
                        >
                          <Play className="h-4 w-4" />
                          <span>Start Routine</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedProfileId(profile.id);
                            openAddExerciseModal(profile.id);
                          }}
                          className="il-card-subtle flex min-h-[44px] items-center justify-center gap-1 px-4 text-xs font-extrabold text-[#1F2933]"
                        >
                          <Plus className="h-4 w-4 text-[#2F9D8E]" />
                          <span>Add Exercise</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-200/70 bg-black/[0.02] p-4">
                        {profile.exercises.length === 0 ? (
                          <p className="text-center text-xs font-medium text-[#52606D]">
                            No exercises yet. Tap &ldquo;Add Exercise&rdquo; or scan equipment!
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {profile.exercises.map((exercise) => (
                              <div
                                key={exercise.id}
                                className="il-card-subtle flex items-center justify-between gap-2 p-3"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate text-sm font-extrabold text-[#1F2933]">
                                      {exercise.exerciseName}
                                    </p>
                                    <span className="rounded-full bg-[#2F9D8E]/12 px-2 py-0.5 text-[10px] font-bold text-[#2F9D8E]">
                                      {exercise.source}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-xs font-bold text-[#2F9D8E]">
                                    {exercise.sets} sets × {exercise.reps} ·{' '}
                                    <span className="text-[#52606D]">{exercise.equipment}</span>
                                  </p>
                                  {exercise.restNotes && (
                                    <p className="mt-0.5 text-[11px] font-medium text-[#52606D]">
                                      {exercise.restNotes}
                                    </p>
                                  )}
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditExerciseModal(exercise)}
                                    aria-label={`Edit ${exercise.exerciseName}`}
                                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[#52606D] hover:bg-black/5"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteExercise(exercise.id)}
                                    aria-label={`Remove ${exercise.exerciseName}`}
                                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[#52606D] hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Profile Modal */}
      {showProfileForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="il-modal-surface w-full max-w-md p-5">
            <h2 className="text-lg font-extrabold text-[#1F2933]">
              {editingProfile ? 'Edit Workout Profile' : 'Create Workout Profile'}
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                  Routine Name
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g., Push Day or Quick Cardio"
                  className="il-input min-h-[46px] w-full px-3.5 text-sm font-semibold text-[#1F2933]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">Focus Area</label>
                  <select
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value)}
                    className="il-input min-h-[46px] w-full px-3 text-sm font-semibold text-[#1F2933]"
                  >
                    <option value="Strength">Strength</option>
                    <option value="Cardio">Cardio</option>
                    <option value="HIIT">HIIT</option>
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Legs">Legs</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="Full Body">Full Body</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={estimatedMin}
                    onChange={(e) => setEstimatedMin(Number(e.target.value) || 30)}
                    className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold tabular-nums text-[#1F2933]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={profileDesc}
                  onChange={(e) => setProfileDesc(e.target.value)}
                  placeholder="e.g., Heavy compounds first, 90s rest"
                  className="il-input min-h-[46px] w-full px-3.5 text-sm font-medium text-[#1F2933]"
                />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold text-[#1F2933]">Tag Color</p>
                <div className="flex gap-2.5">
                  {PROFILE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setProfileColor(color)}
                      aria-label={`Select color ${color}`}
                      className={`h-9 w-9 rounded-full border-2 transition ${
                        profileColor === color ? 'scale-110 border-[#1F2933]' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileForm(false)}
                  className="il-card-subtle min-h-[48px] flex-1 text-xs font-extrabold text-[#52606D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-[#2F9D8E] text-xs font-extrabold text-white"
                >
                  {isSavingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : editingProfile ? (
                    'Save Changes'
                  ) : (
                    'Create Profile'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Exercise Modal */}
      {exerciseTargetProfileId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="il-modal-surface max-h-[90dvh] w-full max-w-md overflow-y-auto p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1F2933]">
                {editingExercise ? 'Edit Exercise' : 'Add Exercise to Routine'}
              </h2>
              {!editingExercise && (
                <button
                  type="button"
                  onClick={() => setShowLibraryPicker((prev) => !prev)}
                  className="rounded-full bg-[#2F9D8E]/15 px-3 py-1.5 text-xs font-extrabold text-[#2F9D8E]"
                >
                  {showLibraryPicker ? 'Custom Entry' : 'Pick from Library'}
                </button>
              )}
            </div>

            {showLibraryPicker && !editingExercise ? (
              <div className="mt-4 space-y-2.5">
                <input
                  type="search"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search 887+ exercises by name, muscle, equipment..."
                  className="il-input min-h-[44px] w-full px-3.5 text-xs font-semibold text-[#1F2933]"
                />
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {filteredLibraryItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setExName(item.name);
                        setExCategory(formatLabel(item.primaryMuscles[0] || item.category));
                        setExEquipment(formatLabel(item.equipment));
                        setExSets(item.category === 'cardio' ? 1 : 3);
                        setExReps(item.category === 'cardio' ? '15 min' : '10-12');
                        setExNotes('60s rest · controlled tempo');
                        setExSource('library');
                        setShowLibraryPicker(false);
                      }}
                      className="il-card-subtle flex w-full items-center justify-between p-3 text-left hover:bg-white"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-extrabold text-[#1F2933]">{item.name}</p>
                        <p className="text-[11px] font-semibold text-[#52606D]">
                          {formatLabel(item.primaryMuscles[0] || item.category)} ·{' '}
                          {formatLabel(item.equipment)}
                        </p>
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-[#2F9D8E]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveExercise} className="mt-4 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                    Exercise Name
                  </label>
                  <input
                    type="text"
                    required
                    value={exName}
                    onChange={(e) => setExName(e.target.value)}
                    placeholder="e.g., Incline Dumbbell Press"
                    className="il-input min-h-[46px] w-full px-3.5 text-sm font-semibold text-[#1F2933]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                      Equipment
                    </label>
                    <input
                      type="text"
                      value={exEquipment}
                      onChange={(e) => setExEquipment(e.target.value)}
                      placeholder="Dumbbells"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-semibold text-[#1F2933]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                      Category
                    </label>
                    <input
                      type="text"
                      value={exCategory}
                      onChange={(e) => setExCategory(e.target.value)}
                      placeholder="Chest"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-semibold text-[#1F2933]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">Sets</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={exSets}
                      onChange={(e) => setExSets(Math.max(1, Number(e.target.value) || 1))}
                      className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold tabular-nums text-[#1F2933]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                      Reps / Time
                    </label>
                    <input
                      type="text"
                      value={exReps}
                      onChange={(e) => setExReps(e.target.value)}
                      placeholder="10-12"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold text-[#1F2933]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                    Rest &amp; Form Notes
                  </label>
                  <input
                    type="text"
                    value={exNotes}
                    onChange={(e) => setExNotes(e.target.value)}
                    placeholder="e.g., 75s rest · pause at bottom"
                    className="il-input min-h-[46px] w-full px-3.5 text-sm font-medium text-[#1F2933]"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseTargetProfileId(null);
                      setEditingExercise(null);
                    }}
                    className="il-card-subtle min-h-[48px] flex-1 text-xs font-extrabold text-[#52606D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingExercise}
                    className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-[#2F9D8E] text-xs font-extrabold text-white"
                  >
                    {isSavingExercise ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : editingExercise ? (
                      'Save Exercise'
                    ) : (
                      'Add Exercise'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
