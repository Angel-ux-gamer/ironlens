'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Dumbbell,
  Edit3,
  Flame,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Play,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useSubscription } from '@/lib/subscription';
import type {
  ExerciseDbItem,
  GlassTint,
  UserPreferences,
  WorkoutLog,
  WorkoutProfile,
  WorkoutProfileExercise,
} from '@/lib/types';
import {
  buildExerciseImageUrl,
  formatLabel,
  getCachedExerciseById,
} from '@/lib/exercise-db';
import { useUiStyle } from '@/lib/ui-style';
import { SupabaseAuthCard } from './SupabaseAuthCard';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { AlternativesSheet } from './AlternativesSheet';

interface ProfilesScreenProps {
  exercisesDb: ExerciseDbItem[];
  subTab: 'routines' | 'settings';
  onChangeSubTab: (next: 'routines' | 'settings') => void;
  authLoading: boolean;
  isLoadingData: boolean;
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
    exerciseId?: string | null;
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
    linkedExerciseId?: string | null;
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

const PROFILE_COLORS = ['#2DD4BF', '#F39C6B', '#F8FAFC', '#60A5FA'];

const GLASS_TINT_SWATCHES: {
  id: GlassTint;
  label: string;
  swatchClass: string;
  proOnly: boolean;
}[] = [
  {
    id: 'default',
    label: 'Obsidian',
    swatchClass: 'from-[#0E1117] to-[#1E293B]',
    proOnly: false,
  },
  {
    id: 'midnight',
    label: 'Midnight Blue',
    swatchClass: 'from-[#0A1328] to-[#1D4ED8]/60',
    proOnly: true,
  },
  {
    id: 'emerald',
    label: 'Emerald Glass',
    swatchClass: 'from-[#081C18] to-[#10B981]/60',
    proOnly: true,
  },
  {
    id: 'gold',
    label: 'Obsidian Gold',
    swatchClass: 'from-[#15120B] to-[#F59E0B]/60',
    proOnly: true,
  },
];

function DailyGoalsForm({
  initialCalorieGoal,
  initialMinutesGoal,
  uiStyle,
  onUpdatePreferences,
}: {
  initialCalorieGoal: number;
  initialMinutesGoal: number;
  uiStyle: 'glass' | 'solid';
  onUpdatePreferences: (patch: Partial<Omit<UserPreferences, 'userId'>>) => Promise<void>;
}) {
  const [calGoal, setCalGoal] = useState(initialCalorieGoal);
  const [minGoal, setMinGoal] = useState(initialMinutesGoal);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      await onUpdatePreferences({
        dailyCalorieGoal: Math.max(100, calGoal || 450),
        dailyMinutesGoal: Math.max(15, minGoal || 45),
        uiStyle,
      });
      setFeedback('Goals synced to your Supabase account.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save goals right now.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-white/10 pt-4">
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
        Daily Progress Targets
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#94A3B8]">Active Minutes</label>
          <input
            type="number"
            min={15}
            max={300}
            value={minGoal}
            onChange={(e) => setMinGoal(Number(e.target.value) || 45)}
            className="il-input min-h-[44px] w-full px-3 text-sm font-extrabold tabular-nums text-teal-300"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#94A3B8]">Calories (kcal)</label>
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
      {feedback && <p className="text-xs font-bold text-teal-300">{feedback}</p>}
      <button
        type="submit"
        disabled={isSaving}
        className="il-btn-primary flex min-h-[46px] w-full items-center justify-center text-xs"
      >
        {isSaving ? 'Saving Goals...' : 'Save Daily Goals'}
      </button>
    </form>
  );
}

export function ProfilesScreen({
  exercisesDb,
  subTab,
  onChangeSubTab,
  authLoading,
  isLoadingData,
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
  const {
    isPro,
    proPlan,
    scansRemaining,
    glassTint,
    setGlassTint,
    openPaywall,
  } = useSubscription();

  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(null);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<WorkoutProfile | null>(null);

  const [profileName, setProfileName] = useState('');
  const [focusArea, setFocusArea] = useState('Strength');
  const [profileDesc, setProfileDesc] = useState('');
  const [profileColor, setProfileColor] = useState(PROFILE_COLORS[0]);
  const [estimatedMin, setEstimatedMin] = useState(35);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFormError, setProfileFormError] = useState<string | null>(null);

  const [exerciseTargetProfileId, setExerciseTargetProfileId] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<WorkoutProfileExercise | null>(null);
  const [linkedExerciseId, setLinkedExerciseId] = useState<string | null>(null);
  const [exName, setExName] = useState('');
  const [exCategory, setExCategory] = useState('Strength');
  const [exEquipment, setExEquipment] = useState('Dumbbells');
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState('10-12');
  const [exNotes, setExNotes] = useState('');
  const [exSource, setExSource] = useState<'library' | 'custom'>('custom');
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
  const autocompleteRef = useRef<HTMLDivElement>(null);
  const [isSavingExercise, setIsSavingExercise] = useState(false);
  const [exerciseFormError, setExerciseFormError] = useState<string | null>(null);

  // Routine exercise animation preview & swap state
  const [previewExercise, setPreviewExercise] = useState<ExerciseDbItem | null>(null);
  const [swapRoutineTarget, setSwapRoutineTarget] = useState<{
    routineExercise: WorkoutProfileExercise;
    dbExercise: ExerciseDbItem;
  } | null>(null);

  const autocompleteMatches = useMemo(() => {
    const q = exName.trim().toLowerCase();
    if (!q) return [];
    return exercisesDb
      .filter((item) => {
        return (
          item.name.toLowerCase().includes(q) ||
          item.equipment.toLowerCase().includes(q) ||
          item.primaryMuscles.some((m) => m.includes(q)) ||
          item.secondaryMuscles.some((m) => m.includes(q))
        );
      })
      .slice(0, 8);
  }, [exName, exercisesDb]);

  useEffect(() => {
    if (!showNameSuggestions) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        autocompleteRef.current &&
        !autocompleteRef.current.contains(event.target as Node)
      ) {
        setShowNameSuggestions(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNameSuggestions(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNameSuggestions]);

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

  const openNewProfileModal = () => {
    setProfileFormError(null);
    setEditingProfile(null);
    setProfileName('');
    setFocusArea('Strength');
    setProfileDesc('');
    setProfileColor(PROFILE_COLORS[0]);
    setEstimatedMin(35);
    setShowProfileForm(true);
  };

  const openEditProfileModal = (profile: WorkoutProfile) => {
    setProfileFormError(null);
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
    setProfileFormError(null);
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
    } catch (err) {
      setProfileFormError(err instanceof Error ? err.message : 'Unable to save workout profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const openAddExerciseModal = (profileId: string) => {
    setExerciseFormError(null);
    setExerciseTargetProfileId(profileId);
    setEditingExercise(null);
    setLinkedExerciseId(null);
    setExName('');
    setExCategory('Strength');
    setExEquipment('Dumbbells');
    setExSets(3);
    setExReps('10-12');
    setExNotes('');
    setExSource('custom');
    setShowLibraryPicker(false);
    setShowNameSuggestions(false);
  };

  const openEditExerciseModal = (exercise: WorkoutProfileExercise) => {
    setExerciseFormError(null);
    setExerciseTargetProfileId(exercise.profileId);
    setEditingExercise(exercise);
    setLinkedExerciseId(exercise.exerciseId ?? null);
    setExName(exercise.exerciseName);
    setExCategory(exercise.category);
    setExEquipment(exercise.equipment);
    setExSets(exercise.sets);
    setExReps(exercise.reps);
    setExNotes(exercise.restNotes ?? '');
    setShowLibraryPicker(false);
    setShowNameSuggestions(false);
  };

  const formatEquipmentOption = (raw: string) => {
    if (raw.toLowerCase() === 'dumbbell') return 'Dumbbells';
    return formatLabel(raw);
  };

  const applySelectedDbExercise = (item: ExerciseDbItem) => {
    setLinkedExerciseId(item.id);
    setExName(item.name);
    setExEquipment(formatEquipmentOption(item.equipment));
    setExCategory(formatLabel(item.category));
    if (!editingExercise) {
      setExSets(item.category === 'cardio' ? 1 : 3);
      setExReps(
        item.category === 'cardio'
          ? '15 min'
          : item.category === 'stretching'
            ? '45s'
            : '10-12'
      );
      if (!exNotes.trim()) {
        setExNotes(
          item.category === 'stretching'
            ? 'Breathe slowly · hold stretch without bouncing'
            : '60s rest · controlled tempo'
        );
      }
      setExSource('library');
    }
    setShowNameSuggestions(false);
  };

  const handleQuickAddSuggestedExercise = async (item: ExerciseDbItem) => {
    if (!exerciseTargetProfileId) return;
    setExerciseFormError(null);
    setIsSavingExercise(true);
    try {
      const defaultSets = item.category === 'cardio' ? 1 : exSets || 3;
      const defaultReps =
        item.category === 'cardio'
          ? '15 min'
          : item.category === 'stretching'
            ? '45s'
            : exReps.trim() || '10-12';
      const defaultNotes =
        exNotes.trim() ||
        (item.category === 'stretching'
          ? 'Breathe slowly · hold stretch without bouncing'
          : '60s rest · controlled tempo');

      await onAddExercise({
        profileId: exerciseTargetProfileId,
        exerciseId: item.id,
        exerciseName: item.name,
        category: formatLabel(item.category),
        equipment: formatEquipmentOption(item.equipment),
        sets: defaultSets,
        reps: defaultReps,
        restNotes: defaultNotes,
        source: 'library',
      });
      setShowNameSuggestions(false);
      setExerciseTargetProfileId(null);
      setEditingExercise(null);
    } catch (err) {
      setExerciseFormError(err instanceof Error ? err.message : 'Unable to add exercise.');
    } finally {
      setIsSavingExercise(false);
    }
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim() || !exerciseTargetProfileId) return;
    setExerciseFormError(null);
    setIsSavingExercise(true);
    try {
      if (editingExercise) {
        await onUpdateExercise({
          exerciseId: editingExercise.id,
          linkedExerciseId,
          exerciseName: exName,
          sets: exSets,
          reps: exReps,
          restNotes: exNotes,
          equipment: exEquipment,
        });
      } else {
        await onAddExercise({
          profileId: exerciseTargetProfileId,
          exerciseId: linkedExerciseId,
          exerciseName: exName,
          category: exCategory,
          equipment: exEquipment,
          sets: exSets,
          reps: exReps,
          restNotes: exNotes,
          source: linkedExerciseId ? 'library' : exSource,
        });
      }
      setShowNameSuggestions(false);
      setExerciseTargetProfileId(null);
      setEditingExercise(null);
    } catch (err) {
      setExerciseFormError(err instanceof Error ? err.message : 'Unable to save exercise.');
    } finally {
      setIsSavingExercise(false);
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
        <p className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
          Cloud Synced Workspace
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
          My Profiles &amp; Settings
        </h1>
      </header>

      {/* Segmented Switcher matching Bottom Nav */}
      <div className="il-segmented-track grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onChangeSubTab('routines')}
          className={`min-h-[44px] rounded-full text-xs font-bold transition ${
            subTab === 'routines'
              ? 'il-segmented-active'
              : 'text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          Custom Workouts
        </button>
        <button
          type="button"
          onClick={() => onChangeSubTab('settings')}
          className={`min-h-[44px] rounded-full text-xs font-bold transition ${
            subTab === 'settings'
              ? 'il-segmented-active'
              : 'text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          Settings &amp; Logs
        </button>
      </div>

      {subTab === 'settings' ? (
        <div className="space-y-4">
          {/* IronLens Pro Status Banner */}
          <section className="glass-card relative overflow-hidden p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/30 bg-teal-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-200">
                  <Crown className="h-3 w-3 text-teal-300" />
                  <span>{isPro ? 'Pro Member · Active' : 'Free Plan'}</span>
                </span>
                <h2 className="mt-2 text-base font-extrabold text-[#F8FAFC]">
                  {isPro
                    ? `IronLens Pro (${proPlan ? formatLabel(proPlan) : 'Active'})`
                    : 'IronLens Pro'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#94A3B8]">
                  {isPro
                    ? 'Unlimited AI scans, custom routines, and exclusive glass tints unlocked.'
                    : `${scansRemaining}/3 weekly scans left · ${profiles.length} saved routines`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openPaywall()}
                className={
                  isPro
                    ? 'il-btn-teal shrink-0 px-3.5 py-2 text-xs font-bold'
                    : 'il-btn-primary shrink-0 px-4 py-2 text-xs'
                }
              >
                {isPro ? 'Manage' : 'Upgrade'}
              </button>
            </div>
          </section>

          {/* Dual UI System (Glass | Solid) + Exclusive Glass Tints */}
          <section className="glass-card p-5">
            <div className="mb-3">
              <h2 className="text-sm font-extrabold text-[#F8FAFC]">Interface Style</h2>
              <p className="text-xs font-medium text-[#94A3B8]">
                Switch between Dark Liquid Glass UI and zero-blur Flat Solid UI.
              </p>
            </div>

            <div className="il-segmented-track grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleSwitchUiStyle('glass')}
                className={`flex min-h-[60px] flex-col items-start justify-center rounded-full px-4 py-2.5 text-left transition ${
                  uiStyle === 'glass'
                    ? 'il-segmented-active'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Layers className="h-4 w-4 text-teal-300" />
                  <span>Glass</span>
                </div>
                <span className="text-[11px] font-medium text-[#94A3B8]">
                  Dark Liquid Glass
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchUiStyle('solid')}
                className={`flex min-h-[60px] flex-col items-start justify-center rounded-full px-4 py-2.5 text-left transition ${
                  uiStyle === 'solid'
                    ? 'il-segmented-active'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Square className="h-4 w-4 text-teal-300" />
                  <span>Solid</span>
                </div>
                <span className="text-[11px] font-medium text-[#94A3B8]">
                  Flat &amp; zero blur
                </span>
              </button>
            </div>

            {/* Exclusive Glass Tints */}
            <div className="mt-4 border-t border-white/10 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#F8FAFC]">
                  <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                  <span>Glass Tints</span>
                </p>
                {!isPro && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    Pro Exclusive
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {GLASS_TINT_SWATCHES.map((swatch) => {
                  const locked = swatch.proOnly && !isPro;
                  const active = glassTint === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        if (uiStyle !== 'glass' && !locked) {
                          handleSwitchUiStyle('glass');
                        }
                        setGlassTint(swatch.id);
                      }}
                      className={`flex min-h-[46px] items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/10 bg-white/[0.04] text-[#94A3B8] hover:bg-white/[0.08]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-5 w-5 shrink-0 rounded-full border border-white/30 bg-gradient-to-br ${swatch.swatchClass}`}
                        />
                        <span className="text-xs font-bold">{swatch.label}</span>
                      </span>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-teal-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Supabase Account Card */}
          {isAuthenticated ? (
            <section className="glass-card p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#F8FAFC]">
                      {userName || 'IronLens Member'}
                    </p>
                    <p className="truncate text-xs font-medium text-[#94A3B8]">{userEmail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/15 px-3.5 text-xs font-bold text-red-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>

              <DailyGoalsForm
                key={`${preferences.userId}-${preferences.dailyCalorieGoal}-${preferences.dailyMinutesGoal}`}
                initialCalorieGoal={preferences.dailyCalorieGoal}
                initialMinutesGoal={preferences.dailyMinutesGoal}
                uiStyle={uiStyle}
                onUpdatePreferences={onUpdatePreferences}
              />
            </section>
          ) : (
            <SupabaseAuthCard
              title="Sign in to sync settings"
              subtitle="Save your daily targets, workout logs, and custom routines to Supabase."
            />
          )}

          {/* Recent Activity Logs */}
          {isAuthenticated && (
            <section className="glass-card p-5">
              <h2 className="mb-3 text-sm font-extrabold text-[#F8FAFC]">
                Recent Activity Logs ({logs.length})
              </h2>
              {logs.length === 0 ? (
                <p className="text-xs font-medium text-[#94A3B8]">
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
                            <Dumbbell className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                          )}
                          <p className="truncate text-sm font-extrabold text-[#F8FAFC]">
                            {log.title}
                          </p>
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#94A3B8]">
                          {log.durationMinutes} min · {log.caloriesBurned} kcal ·{' '}
                          {new Date(log.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        aria-label={`Delete ${log.title}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-red-500/15 hover:text-red-300"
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
          <section className="glass-card p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#F8FAFC]">Install IronLens App</h2>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[#94A3B8]">
                  Configured as a standalone PWA ready for Vercel HTTPS hosting and Android APK
                  packaging via PWABuilder.
                </p>
                <Link
                  href="/privacy"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-teal-300 underline underline-offset-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Privacy Policy
                </Link>
              </div>
            </div>
          </section>
        </div>
      ) : authLoading ? (
        <div className="glass-card flex items-center justify-center gap-2.5 p-8 text-xs font-bold text-[#94A3B8]">
          <Loader2 className="h-5 w-5 animate-spin text-teal-300" />
          <span>Restoring your Supabase session…</span>
        </div>
      ) : !isAuthenticated ? (
        <SupabaseAuthCard />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#F8FAFC]">
                Your Workout Profiles
              </h2>
              <p className="text-xs font-medium text-[#94A3B8]">
                Custom routines saved directly to your Supabase account.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProfileModal}
              className="il-btn-primary inline-flex min-h-[42px] items-center gap-1.5 px-4 text-xs"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>New Routine</span>
            </button>
          </div>

          {isLoadingData && profiles.length === 0 ? (
            <div className="glass-card flex items-center justify-center gap-2.5 p-8 text-xs font-bold text-[#94A3B8]">
              <Loader2 className="h-5 w-5 animate-spin text-teal-300" />
              <span>Loading your workout profiles…</span>
            </div>
          ) : profiles.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-300/25 bg-teal-400/15 text-teal-300">
                <Dumbbell className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-extrabold text-[#F8FAFC]">
                No custom workout profiles yet
              </h3>
              <p className="mt-1 text-xs font-medium text-[#94A3B8]">
                Build your first routine (like &ldquo;Push Day&rdquo; or &ldquo;Quick Cardio&rdquo;)
                or scan gym equipment to add exercises.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={openNewProfileModal}
                  className="il-btn-primary min-h-[42px] px-4 text-xs"
                >
                  + Create Routine
                </button>
                <button
                  type="button"
                  onClick={onGoToScanner}
                  className="il-btn-teal min-h-[42px] px-4 text-xs font-bold"
                >
                  Scan Equipment
                </button>
                <button
                  type="button"
                  onClick={onGoToExplore}
                  className="il-pill min-h-[42px] rounded-full px-4 text-xs font-bold text-[#F8FAFC]"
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
                  <div key={profile.id} className="glass-card overflow-hidden">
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
                              style={{ backgroundColor: profile.color || '#2DD4BF' }}
                            />
                            <h3 className="truncate text-base font-extrabold text-[#F8FAFC]">
                              {profile.name}
                            </h3>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#94A3B8]">
                            {profile.focusArea} · {profile.estimatedMinutes} min ·{' '}
                            {profile.exercises.length} exercises
                          </p>
                          {profile.description && (
                            <p className="mt-1 text-xs font-medium text-[#64748B]">
                              {profile.description}
                            </p>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditProfileModal(profile)}
                            aria-label={`Edit ${profile.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(profile.id)}
                            aria-label={`Delete ${profile.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedProfileId(isExpanded ? null : profile.id)
                            }
                            aria-label={isExpanded ? 'Collapse routine' : 'Expand routine'}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#F8FAFC]"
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
                          className="il-btn-primary flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 text-xs disabled:opacity-45"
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
                          className="il-btn-teal flex min-h-[44px] items-center justify-center gap-1 px-4 text-xs font-bold"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add Exercise</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-white/10 bg-black/20 p-4">
                        {profile.exercises.length === 0 ? (
                          <p className="text-center text-xs font-medium text-[#94A3B8]">
                            No exercises yet. Tap &ldquo;Add Exercise&rdquo; or scan equipment!
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {profile.exercises.map((exercise) => {
                              const linkedDb = getCachedExerciseById(
                                exercisesDb,
                                exercise.exerciseId || exercise.exerciseName
                              );
                              const thumb = linkedDb?.images[0]
                                ? buildExerciseImageUrl(linkedDb.images[0])
                                : null;

                              return (
                                <div
                                  key={exercise.id}
                                  className="il-card-subtle flex items-center justify-between gap-2.5 p-3"
                                >
                                  {linkedDb && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewExercise(linkedDb)}
                                      aria-label={`Animate ${exercise.exerciseName}`}
                                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white"
                                    >
                                      {thumb ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={thumb}
                                          alt={exercise.exerciseName}
                                          loading="lazy"
                                          className="h-full w-full object-contain p-0.5"
                                        />
                                      ) : (
                                        <Play className="h-4 w-4 text-[#2F9D8E]" />
                                      )}
                                    </button>
                                  )}

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (linkedDb) setPreviewExercise(linkedDb);
                                        }}
                                        className={`truncate text-left text-sm font-extrabold text-[#F8FAFC] ${
                                          linkedDb ? 'hover:text-teal-200' : 'cursor-default'
                                        }`}
                                      >
                                        {exercise.exerciseName}
                                      </button>
                                      <span className="shrink-0 rounded-full border border-teal-300/25 bg-teal-400/15 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                                        {exercise.source}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-xs font-bold text-teal-300">
                                      {exercise.sets} sets × {exercise.reps} ·{' '}
                                      <span className="text-[#94A3B8]">{exercise.equipment}</span>
                                    </p>
                                    {exercise.restNotes && (
                                      <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                                        {exercise.restNotes}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditExerciseModal(exercise)}
                                      aria-label={`Edit ${exercise.exerciseName}`}
                                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white"
                                    >
                                      <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteExercise(exercise.id)}
                                      aria-label={`Remove ${exercise.exerciseName}`}
                                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-red-500/15 hover:text-red-300"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="il-modal-surface w-full max-w-md p-5">
            <h2 className="text-lg font-extrabold text-[#F8FAFC]">
              {editingProfile ? 'Edit Workout Profile' : 'Create Workout Profile'}
            </h2>
            {profileFormError && (
              <div className="mt-3 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-200">
                {profileFormError}
              </div>
            )}
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                  Routine Name
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g., Push Day or Quick Cardio"
                  className="il-input min-h-[46px] w-full px-3.5 text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                    Focus Area
                  </label>
                  <select
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value)}
                    className="il-input min-h-[46px] w-full px-3 text-sm font-semibold"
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
                  <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={estimatedMin}
                    onChange={(e) => setEstimatedMin(Number(e.target.value) || 30)}
                    className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={profileDesc}
                  onChange={(e) => setProfileDesc(e.target.value)}
                  placeholder="e.g., Heavy compounds first, 90s rest"
                  className="il-input min-h-[46px] w-full px-3.5 text-sm font-medium"
                />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold text-[#94A3B8]">Tag Color</p>
                <div className="flex gap-2.5">
                  {PROFILE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setProfileColor(color)}
                      aria-label={`Select color ${color}`}
                      className={`h-9 w-9 rounded-full border-2 transition ${
                        profileColor === color ? 'scale-110 border-white' : 'border-transparent'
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
                  className="il-pill min-h-[48px] flex-1 rounded-full text-xs font-bold text-[#94A3B8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="il-btn-primary flex min-h-[48px] flex-1 items-center justify-center text-xs"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="il-modal-surface max-h-[90dvh] w-full max-w-md overflow-y-auto p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                {editingExercise ? 'Edit Exercise' : 'Add Exercise to Routine'}
              </h2>
              {!editingExercise && (
                <button
                  type="button"
                  onClick={() => setShowLibraryPicker((prev) => !prev)}
                  className="il-btn-teal px-3 py-1.5 text-xs font-bold"
                >
                  {showLibraryPicker ? 'Custom Entry' : 'Pick from Library'}
                </button>
              )}
            </div>
            {exerciseFormError && (
              <div className="mt-3 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-200">
                {exerciseFormError}
              </div>
            )}

            {showLibraryPicker && !editingExercise ? (
              <div className="mt-4 space-y-2.5">
                <input
                  type="search"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search 887+ exercises by name, muscle, equipment..."
                  className="il-input min-h-[44px] w-full px-3.5 text-xs font-semibold"
                />
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {filteredLibraryItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        applySelectedDbExercise(item);
                        setShowLibraryPicker(false);
                      }}
                      className="il-card-subtle flex w-full items-center justify-between p-3 text-left hover:bg-white/10"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-extrabold text-[#F8FAFC]">
                          {item.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#94A3B8]">
                          {formatLabel(item.primaryMuscles[0] || item.category)} ·{' '}
                          {formatLabel(item.equipment)}
                        </p>
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-teal-300" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveExercise} className="mt-4 space-y-3.5">
                <div ref={autocompleteRef} className="relative">
                  <label
                    htmlFor="routine-exercise-name"
                    className="mb-1 block text-xs font-bold text-[#94A3B8]"
                  >
                    Exercise Name
                  </label>
                  <input
                    id="routine-exercise-name"
                    type="text"
                    required
                    autoComplete="off"
                    value={exName}
                    onFocus={() => {
                      if (exName.trim() && autocompleteMatches.length > 0) {
                        setShowNameSuggestions(true);
                      }
                    }}
                    onChange={(e) => {
                      const next = e.target.value;
                      setExName(next);
                      setLinkedExerciseId(null);
                      if (!next.trim()) {
                        setShowNameSuggestions(false);
                      } else {
                        setShowNameSuggestions(true);
                      }
                    }}
                    placeholder="Type exercise, muscle (e.g. BACK), or equipment..."
                    className="il-input min-h-[46px] w-full px-3.5 text-sm font-semibold"
                  />

                  {/* Live Searchable Autocomplete Dropdown */}
                  {showNameSuggestions && exName.trim().length > 0 && autocompleteMatches.length > 0 && (
                    <div
                      role="listbox"
                      aria-label="Matching exercises from library"
                      className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0C0F]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
                    >
                      {autocompleteMatches.map((item) => {
                        const thumb = item.images[0]
                          ? buildExerciseImageUrl(item.images[0])
                          : null;
                        const primaryMuscle = formatLabel(item.primaryMuscles[0] || '');

                        return (
                          <div
                            key={item.id}
                            role="option"
                            aria-selected={linkedExerciseId === item.id}
                            className="flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-white/10"
                          >
                            <button
                              type="button"
                              onClick={() => applySelectedDbExercise(item)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white">
                                {thumb ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={thumb}
                                    alt={item.name}
                                    loading="lazy"
                                    className="h-full w-full object-contain p-0.5"
                                  />
                                ) : (
                                  <Dumbbell className="h-4 w-4 text-[#2F9D8E]" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-extrabold text-[#F8FAFC]">
                                  {item.name}
                                </p>
                                <p className="truncate text-[11px] font-medium text-[#94A3B8]">
                                  {formatEquipmentOption(item.equipment)}
                                  {primaryMuscle ? ` · ${primaryMuscle}` : ''} ·{' '}
                                  {formatLabel(item.category)}
                                </p>
                              </div>
                            </button>

                            {!editingExercise && (
                              <button
                                type="button"
                                disabled={isSavingExercise}
                                onClick={() => handleQuickAddSuggestedExercise(item)}
                                className="il-btn-teal inline-flex min-h-[32px] shrink-0 items-center gap-1 px-2.5 text-[11px] font-bold"
                              >
                                <Plus className="h-3 w-3" strokeWidth={2.6} />
                                <span>Add</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                      Equipment
                    </label>
                    <input
                      type="text"
                      value={exEquipment}
                      onChange={(e) => setExEquipment(e.target.value)}
                      placeholder="Dumbbells"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                      Category
                    </label>
                    <input
                      type="text"
                      value={exCategory}
                      onChange={(e) => setExCategory(e.target.value)}
                      placeholder="Chest"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#94A3B8]">Sets</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={exSets}
                      onChange={(e) => setExSets(Math.max(1, Number(e.target.value) || 1))}
                      className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                      Reps / Time
                    </label>
                    <input
                      type="text"
                      value={exReps}
                      onChange={(e) => setExReps(e.target.value)}
                      placeholder="10-12"
                      className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#94A3B8]">
                    Rest &amp; Form Notes
                  </label>
                  <input
                    type="text"
                    value={exNotes}
                    onChange={(e) => setExNotes(e.target.value)}
                    placeholder="e.g., 75s rest · pause at bottom"
                    className="il-input min-h-[46px] w-full px-3.5 text-sm font-medium"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseTargetProfileId(null);
                      setEditingExercise(null);
                    }}
                    className="il-pill min-h-[48px] flex-1 rounded-full text-xs font-bold text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingExercise}
                    className="il-btn-primary flex min-h-[48px] flex-1 items-center justify-center text-xs"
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

      {/* Exercise Detail Animation Modal from Routine View */}
      <ExerciseDetailModal
        exercise={previewExercise}
        onClose={() => setPreviewExercise(null)}
        onOpenAlternatives={(ex) => {
          const currentRoutine = profiles
            .flatMap((p) => p.exercises)
            .find(
              (re) =>
                re.exerciseId === ex.id ||
                re.exerciseName.toLowerCase() === ex.name.toLowerCase()
            );
          setPreviewExercise(null);
          if (currentRoutine) {
            setSwapRoutineTarget({ routineExercise: currentRoutine, dbExercise: ex });
          }
        }}
        onAddToProfile={(ex) => {
          setPreviewExercise(null);
          if (profiles[0]) {
            openAddExerciseModal(profiles[0].id);
            applySelectedDbExercise(ex);
          }
        }}
      />

      <AlternativesSheet
        key={swapRoutineTarget?.dbExercise.id ?? 'routine-swap-none'}
        sourceExercise={swapRoutineTarget?.dbExercise ?? null}
        allExercises={exercisesDb}
        allowSwapInWorkout={Boolean(swapRoutineTarget)}
        onClose={() => setSwapRoutineTarget(null)}
        onSwapInWorkout={(alt) => {
          if (!swapRoutineTarget) return;
          const target = swapRoutineTarget.routineExercise;
          onUpdateExercise({
            exerciseId: target.id,
            linkedExerciseId: alt.id,
            exerciseName: alt.name,
            sets: target.sets,
            reps: target.reps,
            restNotes: target.restNotes ?? undefined,
            equipment: formatEquipmentOption(alt.equipment),
          }).catch(() => {});
        }}
        onAddToProfile={(alt) => {
          if (!swapRoutineTarget) return;
          onAddExercise({
            profileId: swapRoutineTarget.routineExercise.profileId,
            exerciseId: alt.id,
            exerciseName: alt.name,
            category: formatLabel(alt.category),
            equipment: formatEquipmentOption(alt.equipment),
            sets: 3,
            reps: '10-12',
            restNotes: '60s rest · controlled tempo',
            source: 'library',
          }).catch(() => {});
          setSwapRoutineTarget(null);
        }}
        onSelectExercise={(alt) => {
          setSwapRoutineTarget(null);
          setPreviewExercise(alt);
        }}
      />
    </div>
  );
}
