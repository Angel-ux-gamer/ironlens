'use client';

import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { CheckCircle2, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  clearCachedDashboard,
  readCachedDashboard,
  writeCachedDashboard,
} from '@/lib/local-cache';
import {
  addExerciseToProfile,
  createWorkoutProfile,
  deleteProfileExercise,
  deleteWorkoutLog,
  deleteWorkoutProfile,
  fetchUserDashboardData,
  insertWorkoutLog,
  updateProfileExercise,
  updateWorkoutProfile,
  upsertUserPreferences,
} from '@/lib/supabase-data';
import { loadExerciseDatabase } from '@/lib/exercise-db';
import type {
  AppTab,
  CatalogWorkout,
  ExerciseDbItem,
  UserPreferences,
  WorkoutLog,
  WorkoutProfile,
} from '@/lib/types';
import { UiStyleProvider, useUiStyle } from '@/lib/ui-style';
import { SubscriptionProvider, useSubscription } from '@/lib/subscription';
import { PwaRegister } from '@/components/PwaRegister';
import { BottomNav } from '@/components/BottomNav';
import { HomeScreen } from '@/components/HomeScreen';
import { ExploreScreen } from '@/components/ExploreScreen';
import { ScannerScreen } from '@/components/ScannerScreen';
import { ProfilesScreen } from '@/components/ProfilesScreen';
import { CardioLogModal } from '@/components/CardioLogModal';
import { AddToProfileModal, type ExerciseDraft } from '@/components/AddToProfileModal';
import { ActiveWorkoutModal, type ActiveWorkoutSession } from '@/components/ActiveWorkoutModal';
import { ProPaywallModal } from '@/components/ProPaywallModal';

const DEFAULT_PREFERENCES: UserPreferences = {
  userId: '',
  fullName: null,
  dailyCalorieGoal: 450,
  dailyWorkoutGoal: 1,
  dailyMinutesGoal: 45,
  uiStyle: 'glass',
};

function IronLensShell({
  user,
  authLoading,
  onClearUserData,
}: {
  user: User | null;
  authLoading: boolean;
  onClearUserData: () => void;
}) {
  const { setUiStyle } = useUiStyle();
  const {
    isPro,
    proPlan,
    glassTint,
    paywallOpen,
    paywallReason,
    closePaywall,
  } = useSubscription();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [profilesSubTab, setProfilesSubTab] = useState<'routines' | 'settings'>('routines');

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [exercisesDb, setExercisesDb] = useState<ExerciseDbItem[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<WorkoutProfile[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  const [showCardioModal, setShowCardioModal] = useState(false);
  const [exerciseDraft, setExerciseDraft] = useState<ExerciseDraft | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveWorkoutSession | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Load free-exercise-db dataset once per session
  useEffect(() => {
    let active = true;
    loadExerciseDatabase()
      .then((list) => {
        if (active) setExercisesDb(list);
      })
      .catch((err) => {
        if (active) {
          setDbError(err instanceof Error ? err.message : 'Unable to load exercise database.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Support PWA manifest shortcut deep links (?tab=scan | ?tab=explore | ?tab=profiles)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'scan' || tabParam === 'explore' || tabParam === 'profiles') {
      const timer = window.setTimeout(() => setActiveTab(tabParam), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const loadUserCloudData = useCallback(
    async (currentUser: User) => {
      setIsLoadingData(true);
      try {
        const cached = await readCachedDashboard(currentUser.id);
        if (cached) {
          setProfiles(cached.profiles);
          setLogs(cached.logs);
          setPreferences(cached.preferences);
        }

        const data = await fetchUserDashboardData(currentUser.id);
        setProfiles(data.profiles);
        setLogs(data.logs);
        setPreferences(data.preferences);
        await writeCachedDashboard(currentUser.id, data);

        if (
          typeof window !== 'undefined' &&
          !window.localStorage.getItem('ironlens-ui-style') &&
          data.preferences.uiStyle
        ) {
          setUiStyle(data.preferences.uiStyle);
        }
      } catch (err) {
        console.error('[IronLens] Failed to sync cloud data:', err);
        showToast(err instanceof Error ? err.message : 'Unable to load Supabase data.');
      } finally {
        setIsLoadingData(false);
      }
    },
    [setUiStyle, showToast]
  );

  // Wait for Supabase Auth session before fetching or resetting state
  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      if (user) {
        loadUserCloudData(user);
      } else {
        setProfiles([]);
        setLogs([]);
        setPreferences(DEFAULT_PREFERENCES);
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [authLoading, loadUserCloudData, user]);

  const userName =
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    preferences.fullName ||
    user?.email?.split('@')[0] ||
    null;

  const handleSelectTab = (tab: AppTab, subTab?: 'routines' | 'settings') => {
    setActiveTab(tab);
    if (subTab) {
      setProfilesSubTab(subTab);
    }
  };

  const handleRequireAuth = () => {
    setActiveTab('profiles');
    setProfilesSubTab('routines');
    showToast('Sign in to save routines and logs to your Supabase account.');
  };

  const syncLocalCache = useCallback(
    (
      nextProfiles: WorkoutProfile[],
      nextLogs: WorkoutLog[],
      nextPrefs: UserPreferences
    ) => {
      if (!user) return;
      void writeCachedDashboard(user.id, {
        profiles: nextProfiles,
        logs: nextLogs,
        preferences: nextPrefs,
      });
    },
    [user]
  );

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    const currentUserId = user?.id;
    if (supabase) {
      await supabase.auth.signOut();
    }
    await clearCachedDashboard(currentUserId);
    setProfiles([]);
    setLogs([]);
    setPreferences(DEFAULT_PREFERENCES);
    onClearUserData();
    showToast('Signed out.');
  };

  const handleCreateProfile = async (params: {
    name: string;
    focusArea: string;
    description?: string;
    color: string;
    estimatedMinutes: number;
  }) => {
    if (!user) {
      handleRequireAuth();
      return;
    }
    const created = await createWorkoutProfile({ userId: user.id, ...params });
    const nextProfiles = [...profiles, created];
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast(`Created "${created.name}"`);
  };

  const handleUpdateProfile = async (params: {
    profileId: string;
    name: string;
    focusArea: string;
    description?: string;
    color: string;
    estimatedMinutes: number;
  }) => {
    if (!user) return;
    await updateWorkoutProfile({ userId: user.id, ...params });
    const nextProfiles = profiles.map((p) =>
      p.id === params.profileId
        ? {
            ...p,
            name: params.name.trim(),
            focusArea: params.focusArea.trim(),
            description: params.description?.trim() || null,
            color: params.color,
            estimatedMinutes: params.estimatedMinutes,
          }
        : p
    );
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast('Routine updated.');
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (!user) return;
    await deleteWorkoutProfile(profileId, user.id);
    const nextProfiles = profiles.filter((p) => p.id !== profileId);
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast('Routine deleted.');
  };

  const handleAddExercise = async (params: {
    profileId: string;
    exerciseId?: string | null;
    exerciseName: string;
    category: string;
    equipment: string;
    sets: number;
    reps: string;
    restNotes?: string;
    source: 'library' | 'scanner' | 'custom';
  }) => {
    if (!user) {
      handleRequireAuth();
      return;
    }
    const target = profiles.find((p) => p.id === params.profileId);
    const created = await addExerciseToProfile({
      userId: user.id,
      ...params,
      sortOrder: target?.exercises.length ?? 0,
    });
    const nextProfiles = profiles.map((p) =>
      p.id === params.profileId ? { ...p, exercises: [...p.exercises, created] } : p
    );
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast(`Added "${created.exerciseName}"`);
  };

  const handleCreateProfileAndAdd = async (params: {
    profileName: string;
    focusArea: string;
    draft: ExerciseDraft;
  }) => {
    if (!user) {
      handleRequireAuth();
      return;
    }
    const newProfile = await createWorkoutProfile({
      userId: user.id,
      name: params.profileName,
      focusArea: params.focusArea,
      color: '#2F9D8E',
      estimatedMinutes: 35,
    });
    const createdEx = await addExerciseToProfile({
      userId: user.id,
      profileId: newProfile.id,
      exerciseId: params.draft.exerciseId ?? null,
      exerciseName: params.draft.exerciseName,
      category: params.draft.category,
      equipment: params.draft.equipment,
      sets: params.draft.sets,
      reps: params.draft.reps,
      restNotes: params.draft.restNotes,
      source: params.draft.source,
      sortOrder: 0,
    });
    const nextProfiles = [...profiles, { ...newProfile, exercises: [createdEx] }];
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast(`Saved to new profile "${newProfile.name}"`);
  };

  const handleUpdateExercise = async (params: {
    exerciseId: string;
    linkedExerciseId?: string | null;
    exerciseName: string;
    sets: number;
    reps: string;
    restNotes?: string;
    equipment: string;
  }) => {
    if (!user) return;
    await updateProfileExercise({ userId: user.id, ...params });
    const nextProfiles = profiles.map((p) => ({
      ...p,
      exercises: p.exercises.map((ex) =>
        ex.id === params.exerciseId
          ? {
              ...ex,
              exerciseId:
                params.linkedExerciseId !== undefined
                  ? params.linkedExerciseId
                  : ex.exerciseId,
              exerciseName: params.exerciseName.trim(),
              sets: params.sets,
              reps: params.reps.trim(),
              restNotes: params.restNotes?.trim() || null,
              equipment: params.equipment.trim(),
            }
          : ex
      ),
    }));
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast('Exercise updated.');
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    if (!user) return;
    await deleteProfileExercise(exerciseId, user.id);
    const nextProfiles = profiles.map((p) => ({
      ...p,
      exercises: p.exercises.filter((ex) => ex.id !== exerciseId),
    }));
    setProfiles(nextProfiles);
    syncLocalCache(nextProfiles, logs, preferences);
    showToast('Exercise removed.');
  };

  const handleSaveWorkoutLog = async (params: {
    title: string;
    profileId?: string | null;
    logType: 'workout' | 'cardio';
    durationMinutes: number;
    caloriesBurned: number;
    notes?: string;
  }) => {
    if (!user) {
      handleRequireAuth();
      return;
    }
    const created = await insertWorkoutLog({ userId: user.id, ...params });
    const nextLogs = [created, ...logs];
    setLogs(nextLogs);
    syncLocalCache(profiles, nextLogs, preferences);
    showToast(`Logged "${created.title}" (+${created.caloriesBurned} kcal)`);
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user) return;
    await deleteWorkoutLog(logId, user.id);
    const nextLogs = logs.filter((l) => l.id !== logId);
    setLogs(nextLogs);
    syncLocalCache(profiles, nextLogs, preferences);
    showToast('Activity log deleted.');
  };

  const handleUpdatePreferences = async (patch: Partial<Omit<UserPreferences, 'userId'>>) => {
    if (!user) return;
    const merged: UserPreferences = {
      ...preferences,
      ...patch,
      userId: user.id,
      fullName: preferences.fullName ?? userName,
    };
    setPreferences(merged);
    syncLocalCache(profiles, logs, merged);
    await upsertUserPreferences(user.id, merged);
  };

  const startCatalogWorkout = (workout: CatalogWorkout) => {
    setActiveSession({
      title: workout.title,
      logType: workout.category === 'Cardio' || workout.category === 'HIIT' ? 'cardio' : 'workout',
      estimatedCalories: workout.calories,
      exercises: workout.exercises.map((ex, idx) => ({
        id: `${workout.id}-${idx}`,
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        restNotes: ex.restNotes,
        equipment: ex.equipment,
      })),
    });
  };

  const startProfileRoutine = (profile: WorkoutProfile) => {
    setActiveSession({
      title: profile.name,
      profileId: profile.id,
      logType: profile.focusArea === 'Cardio' || profile.focusArea === 'HIIT' ? 'cardio' : 'workout',
      estimatedCalories: Math.max(120, profile.estimatedMinutes * 8),
      exercises: profile.exercises.map((ex) => ({
        id: ex.id,
        name: ex.exerciseName,
        sets: ex.sets,
        reps: ex.reps,
        restNotes: ex.restNotes,
        equipment: ex.equipment,
      })),
    });
  };

  const orbColors =
    glassTint === 'midnight'
      ? {
          a: 'bg-[#1E3A8A]/35',
          b: 'bg-[#312E81]/35',
          c: 'bg-[#0F172A]/45',
        }
      : glassTint === 'emerald'
        ? {
            a: 'bg-[#065F46]/35',
            b: 'bg-[#0F766E]/30',
            c: 'bg-[#064E3B]/35',
          }
        : glassTint === 'gold'
          ? {
              a: 'bg-[#92400E]/30',
              b: 'bg-[#78350F]/30',
              c: 'bg-[#451A03]/35',
            }
          : {
              a: 'bg-[#0F2E2E]/35',
              b: 'bg-[#1E1B4B]/30',
              c: 'bg-[#1E293B]/35',
            };

  return (
    <div className="relative min-h-dvh pb-32 text-[#F8FAFC]">
      {/* Subtle Ambient Dark Liquid-Glass Light Orbs (hidden in Solid UI) */}
      <div
        aria-hidden="true"
        className="il-ambient-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className={`il-orb-a absolute -left-24 -top-24 h-80 w-80 rounded-full ${orbColors.a} blur-3xl`} />
        <div className={`il-orb-b absolute -right-20 top-28 h-80 w-80 rounded-full ${orbColors.b} blur-3xl`} />
        <div className={`il-orb-c absolute -bottom-24 left-8 h-96 w-96 rounded-full ${orbColors.c} blur-3xl`} />
        <div className={`il-orb-a absolute bottom-24 right-4 h-72 w-72 rounded-full ${orbColors.a} blur-3xl`} />
      </div>

      <PwaRegister />

      <main className="mx-auto w-full max-w-md px-4 pt-3">
        {activeTab === 'home' && (
          <HomeScreen
            userName={userName}
            isAuthenticated={Boolean(user)}
            isLoadingData={isLoadingData}
            profiles={profiles}
            logs={logs}
            preferences={preferences}
            onNavigate={handleSelectTab}
            onOpenCardioModal={() => setShowCardioModal(true)}
            onStartRoutine={startProfileRoutine}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreScreen
            exercisesDb={exercisesDb}
            isLoadingDb={isLoadingDb}
            dbError={dbError}
            onStartWorkout={startCatalogWorkout}
            onAddExerciseToProfile={(draft) => setExerciseDraft(draft)}
          />
        )}

        {activeTab === 'scan' && (
          <ScannerScreen onAddExerciseToProfile={(draft) => setExerciseDraft(draft)} />
        )}

        {activeTab === 'profiles' && (
          <ProfilesScreen
            exercisesDb={exercisesDb}
            subTab={profilesSubTab}
            onChangeSubTab={setProfilesSubTab}
            authLoading={authLoading}
            isLoadingData={isLoadingData}
            isAuthenticated={Boolean(user)}
            userEmail={user?.email ?? null}
            userName={userName}
            profiles={profiles}
            logs={logs}
            preferences={preferences}
            onSignOut={handleSignOut}
            onCreateProfile={handleCreateProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
            onAddExercise={(params) => handleAddExercise(params)}
            onUpdateExercise={handleUpdateExercise}
            onDeleteExercise={handleDeleteExercise}
            onStartRoutine={startProfileRoutine}
            onUpdatePreferences={handleUpdatePreferences}
            onDeleteLog={handleDeleteLog}
            onGoToScanner={() => setActiveTab('scan')}
            onGoToExplore={() => setActiveTab('explore')}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        profilesSubTab={profilesSubTab}
        onSelectTab={handleSelectTab}
      />

      {/* Cardio Log Modal */}
      <CardioLogModal
        isOpen={showCardioModal}
        isAuthenticated={Boolean(user)}
        onClose={() => setShowCardioModal(false)}
        onRequireAuth={handleRequireAuth}
        onSaveCardio={(params) =>
          handleSaveWorkoutLog({
            ...params,
            logType: 'cardio',
          })
        }
      />

      {/* Add Exercise to Profile Modal (used by AI Scanner & Explore) */}
      <AddToProfileModal
        key={exerciseDraft?.exerciseName ?? 'closed'}
        draft={exerciseDraft}
        profiles={profiles}
        isAuthenticated={Boolean(user)}
        onClose={() => setExerciseDraft(null)}
        onRequireAuth={handleRequireAuth}
        onCreateProfileAndAdd={handleCreateProfileAndAdd}
        onAddToExistingProfile={({ profileId, draft }) =>
          handleAddExercise({
            profileId,
            exerciseId: draft.exerciseId ?? null,
            exerciseName: draft.exerciseName,
            category: draft.category,
            equipment: draft.equipment,
            sets: draft.sets,
            reps: draft.reps,
            restNotes: draft.restNotes,
            source: draft.source,
          })
        }
      />

      {/* Live Active Workout Runner */}
      <ActiveWorkoutModal
        key={activeSession?.title ?? 'idle'}
        session={activeSession}
        isAuthenticated={Boolean(user)}
        onClose={() => setActiveSession(null)}
        onRequireAuth={handleRequireAuth}
        onCompleteWorkout={handleSaveWorkoutLog}
      />

      {/* IronLens Pro Paywall Modal */}
      <ProPaywallModal
        isOpen={paywallOpen}
        reason={paywallReason}
        isPro={isPro}
        currentPlan={proPlan}
        onClose={closePaywall}
        onUpgrade={(plan) => {
          closePaywall();
          const label =
            plan === 'monthly'
              ? 'Monthly (₹129/mo)'
              : plan === 'yearly'
                ? 'Yearly (₹899/yr)'
                : 'Founding Lifetime (₹1,499)';
          showToast(`IronLens Pro ${label} — Razorpay Checkout coming soon. Contact to activate.`);
        }}
      />

      {/* Floating Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 top-4 z-50 mx-auto flex max-w-md items-center justify-between gap-2 rounded-full border border-white/15 bg-[#0E1117]/90 px-4 py-3 text-xs font-bold text-[#F8FAFC] shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const timer = window.setTimeout(() => {
        if (active) setAuthLoading(false);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('[IronLens] Error resolving auth session:', error);
        }
        setUser(data.session?.user ?? null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <UiStyleProvider>
      <SubscriptionProvider user={user}>
        <IronLensShell
          user={user}
          authLoading={authLoading}
          onClearUserData={() => setUser(null)}
        />
      </SubscriptionProvider>
    </UiStyleProvider>
  );
}
