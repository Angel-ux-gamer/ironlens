import { getSupabaseBrowserClient } from './supabase/client';
import type {
  UserPreferences,
  WorkoutLog,
  WorkoutProfile,
  WorkoutProfileExercise,
} from './types';

function requireSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

export async function fetchUserDashboardData(userId: string): Promise<{
  profiles: WorkoutProfile[];
  logs: WorkoutLog[];
  preferences: UserPreferences;
}> {
  const supabase = requireSupabase();

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    console.error('[IronLens] Supabase auth.getSession() error:', sessionError);
    throw new Error(sessionError.message);
  }
  const activeSession = sessionData.session;
  if (!activeSession || activeSession.user.id !== userId) {
    console.error(
      '[IronLens] Aborted workout_profiles fetch: no active authenticated session for user',
      { expectedUserId: userId, sessionUserId: activeSession?.user?.id ?? null }
    );
    throw new Error('Authentication session not ready yet.');
  }

  const [profilesRes, logsRes, prefsRes] = await Promise.all([
    supabase
      .from('workout_profiles')
      .select('id, user_id, name, focus_area, description, color, estimated_minutes, created_at, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('workout_logs')
      .select('id, user_id, profile_id, title, log_type, duration_minutes, calories_burned, notes, completed_at')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(120),
    supabase
      .from('user_preferences')
      .select('user_id, full_name, daily_calorie_goal, daily_workout_goal, daily_minutes_goal, ui_style')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  const exercisesRes = await supabase
    .from('workout_profile_exercises')
    .select('id, user_id, profile_id, exercise_id, exercise_name, category, equipment, sets, reps, rest_notes, source, sort_order, created_at')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  let exerciseRows: Array<{
    id: string;
    user_id: string;
    profile_id: string;
    exercise_id?: string | null;
    exercise_name: string;
    category: string;
    equipment: string;
    sets: number;
    reps: string;
    rest_notes: string | null;
    source: 'library' | 'scanner' | 'custom';
    sort_order: number;
    created_at: string;
  }> = exercisesRes.data ?? [];
  let exerciseError = exercisesRes.error;

  if (exerciseError && exerciseError.message.includes('exercise_id')) {
    const legacyRes = await supabase
      .from('workout_profile_exercises')
      .select('id, user_id, profile_id, exercise_name, category, equipment, sets, reps, rest_notes, source, sort_order, created_at')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    exerciseRows = legacyRes.data ?? [];
    exerciseError = legacyRes.error;
  }

  if (profilesRes.error) {
    console.error('[IronLens] Error fetching workout_profiles:', profilesRes.error);
    throw new Error(profilesRes.error.message);
  }
  if (exerciseError) {
    console.error('[IronLens] Error fetching workout_profile_exercises:', exerciseError);
    throw new Error(exerciseError.message);
  }
  if (logsRes.error) {
    console.error('[IronLens] Error fetching workout_logs:', logsRes.error);
    throw new Error(logsRes.error.message);
  }
  if (prefsRes.error) {
    console.error('[IronLens] Error fetching user_preferences:', prefsRes.error);
  }

  const exercisesByProfile = new Map<string, WorkoutProfileExercise[]>();
  for (const row of exerciseRows) {
    const mapped: WorkoutProfileExercise = {
      id: row.id,
      userId: row.user_id,
      profileId: row.profile_id,
      exerciseId: row.exercise_id ?? null,
      exerciseName: row.exercise_name,
      category: row.category,
      equipment: row.equipment,
      sets: row.sets,
      reps: row.reps,
      restNotes: row.rest_notes,
      source: row.source,
      sortOrder: row.sort_order,
      createdAt: row.created_at,
    };
    const list = exercisesByProfile.get(row.profile_id) ?? [];
    list.push(mapped);
    exercisesByProfile.set(row.profile_id, list);
  }

  const profiles: WorkoutProfile[] = (profilesRes.data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    focusArea: row.focus_area,
    description: row.description,
    color: row.color,
    estimatedMinutes: row.estimated_minutes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    exercises: exercisesByProfile.get(row.id) ?? [],
  }));

  const logs: WorkoutLog[] = (logsRes.data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    profileId: row.profile_id,
    title: row.title,
    logType: row.log_type,
    durationMinutes: row.duration_minutes,
    caloriesBurned: row.calories_burned,
    notes: row.notes,
    completedAt: row.completed_at,
  }));

  const prefRow = prefsRes.data;
  const preferences: UserPreferences = {
    userId,
    fullName: prefRow?.full_name ?? null,
    dailyCalorieGoal: prefRow?.daily_calorie_goal ?? 450,
    dailyWorkoutGoal: prefRow?.daily_workout_goal ?? 1,
    dailyMinutesGoal: prefRow?.daily_minutes_goal ?? 45,
    uiStyle: prefRow?.ui_style === 'solid' ? 'solid' : 'glass',
  };

  return { profiles, logs, preferences };
}

export async function upsertUserPreferences(
  userId: string,
  patch: Partial<Omit<UserPreferences, 'userId'>>
): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('user_preferences').upsert(
    {
      user_id: userId,
      full_name: patch.fullName,
      daily_calorie_goal: patch.dailyCalorieGoal,
      daily_workout_goal: patch.dailyWorkoutGoal,
      daily_minutes_goal: patch.dailyMinutesGoal,
      ui_style: patch.uiStyle,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error(error.message);
}

export async function createWorkoutProfile(params: {
  userId: string;
  name: string;
  focusArea: string;
  description?: string;
  color: string;
  estimatedMinutes: number;
}): Promise<WorkoutProfile> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('workout_profiles')
    .insert({
      user_id: params.userId,
      name: params.name.trim(),
      focus_area: params.focusArea.trim() || 'Full Body',
      description: params.description?.trim() || null,
      color: params.color,
      estimated_minutes: Math.max(5, params.estimatedMinutes || 30),
    })
    .select('id, user_id, name, focus_area, description, color, estimated_minutes, created_at, updated_at')
    .single();

  if (error) throw new Error(error.message);

  return {
    id: data.id,
    userId: data.user_id,
    name: data.name,
    focusArea: data.focus_area,
    description: data.description,
    color: data.color,
    estimatedMinutes: data.estimated_minutes,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    exercises: [],
  };
}

export async function updateWorkoutProfile(params: {
  profileId: string;
  userId: string;
  name: string;
  focusArea: string;
  description?: string;
  color: string;
  estimatedMinutes: number;
}): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('workout_profiles')
    .update({
      name: params.name.trim(),
      focus_area: params.focusArea.trim() || 'Full Body',
      description: params.description?.trim() || null,
      color: params.color,
      estimated_minutes: Math.max(5, params.estimatedMinutes || 30),
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.profileId)
    .eq('user_id', params.userId);

  if (error) throw new Error(error.message);
}

export async function deleteWorkoutProfile(profileId: string, userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('workout_profiles')
    .delete()
    .eq('id', profileId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

export async function addExerciseToProfile(params: {
  userId: string;
  profileId: string;
  exerciseId?: string | null;
  exerciseName: string;
  category: string;
  equipment: string;
  sets: number;
  reps: string;
  restNotes?: string;
  source: 'library' | 'scanner' | 'custom';
  sortOrder?: number;
}): Promise<WorkoutProfileExercise> {
  const supabase = requireSupabase();
  const basePayload = {
    user_id: params.userId,
    profile_id: params.profileId,
    exercise_name: params.exerciseName.trim(),
    category: params.category.trim() || 'Strength',
    equipment: params.equipment.trim() || 'Bodyweight',
    sets: Math.max(1, params.sets || 3),
    reps: params.reps.trim() || '10-12',
    rest_notes: params.restNotes?.trim() || null,
    source: params.source,
    sort_order: params.sortOrder ?? 0,
  };

  const primaryRes = await supabase
    .from('workout_profile_exercises')
    .insert({ ...basePayload, exercise_id: params.exerciseId ?? null })
    .select('id, user_id, profile_id, exercise_id, exercise_name, category, equipment, sets, reps, rest_notes, source, sort_order, created_at')
    .single();

  let data: {
    id: string;
    user_id: string;
    profile_id: string;
    exercise_id?: string | null;
    exercise_name: string;
    category: string;
    equipment: string;
    sets: number;
    reps: string;
    rest_notes: string | null;
    source: 'library' | 'scanner' | 'custom';
    sort_order: number;
    created_at: string;
  } | null = primaryRes.data;
  let insertError = primaryRes.error;

  if (insertError && insertError.message.includes('exercise_id')) {
    const legacy = await supabase
      .from('workout_profile_exercises')
      .insert(basePayload)
      .select('id, user_id, profile_id, exercise_name, category, equipment, sets, reps, rest_notes, source, sort_order, created_at')
      .single();
    data = legacy.data;
    insertError = legacy.error;
  }

  if (insertError || !data) throw new Error(insertError?.message || 'Unable to add exercise.');

  return {
    id: data.id,
    userId: data.user_id,
    profileId: data.profile_id,
    exerciseId: data.exercise_id ?? null,
    exerciseName: data.exercise_name,
    category: data.category,
    equipment: data.equipment,
    sets: data.sets,
    reps: data.reps,
    restNotes: data.rest_notes,
    source: data.source,
    sortOrder: data.sort_order,
    createdAt: data.created_at,
  };
}

export async function updateProfileExercise(params: {
  exerciseId: string;
  userId: string;
  linkedExerciseId?: string | null;
  exerciseName: string;
  sets: number;
  reps: string;
  restNotes?: string;
  equipment: string;
}): Promise<void> {
  const supabase = requireSupabase();
  const basePatch = {
    exercise_name: params.exerciseName.trim(),
    sets: Math.max(1, params.sets || 3),
    reps: params.reps.trim() || '10-12',
    rest_notes: params.restNotes?.trim() || null,
    equipment: params.equipment.trim() || 'Bodyweight',
  };

  let { error } = await supabase
    .from('workout_profile_exercises')
    .update(
      params.linkedExerciseId !== undefined
        ? { ...basePatch, exercise_id: params.linkedExerciseId }
        : basePatch
    )
    .eq('id', params.exerciseId)
    .eq('user_id', params.userId);

  if (error && error.message.includes('exercise_id')) {
    const legacy = await supabase
      .from('workout_profile_exercises')
      .update(basePatch)
      .eq('id', params.exerciseId)
      .eq('user_id', params.userId);
    error = legacy.error;
  }

  if (error) throw new Error(error.message);
}

export async function deleteProfileExercise(exerciseId: string, userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('workout_profile_exercises')
    .delete()
    .eq('id', exerciseId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

export async function insertWorkoutLog(params: {
  userId: string;
  profileId?: string | null;
  title: string;
  logType: 'workout' | 'cardio';
  durationMinutes: number;
  caloriesBurned: number;
  notes?: string;
}): Promise<WorkoutLog> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('workout_logs')
    .insert({
      user_id: params.userId,
      profile_id: params.profileId ?? null,
      title: params.title.trim(),
      log_type: params.logType,
      duration_minutes: Math.max(1, Math.round(params.durationMinutes)),
      calories_burned: Math.max(0, Math.round(params.caloriesBurned)),
      notes: params.notes?.trim() || null,
      completed_at: new Date().toISOString(),
    })
    .select('id, user_id, profile_id, title, log_type, duration_minutes, calories_burned, notes, completed_at')
    .single();

  if (error) throw new Error(error.message);

  return {
    id: data.id,
    userId: data.user_id,
    profileId: data.profile_id,
    title: data.title,
    logType: data.log_type,
    durationMinutes: data.duration_minutes,
    caloriesBurned: data.calories_burned,
    notes: data.notes,
    completedAt: data.completed_at,
  };
}

export async function deleteWorkoutLog(logId: string, userId: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('workout_logs')
    .delete()
    .eq('id', logId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}
