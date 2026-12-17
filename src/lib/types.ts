export type AppTab = 'home' | 'explore' | 'scan' | 'profiles';

export type ProPlan = 'monthly' | 'yearly' | 'lifetime';

export type GlassTint = 'default' | 'midnight' | 'emerald' | 'gold';

export interface SubscriptionState {
  isPro: boolean;
  proPlan: ProPlan | null;
  scansUsedThisWeek: number;
  scansResetAt: string;
  glassTint: GlassTint;
}

export type WorkoutCategory =
  | 'All'
  | 'Strength'
  | 'Cardio'
  | 'Stretching'
  | 'Plyometrics'
  | 'Powerlifting'
  | 'Strongman'
  | 'Olympic Weightlifting';

export interface ExerciseDbRaw {
  id: string;
  name: string;
  force?: string | null;
  level?: string | null;
  mechanic?: string | null;
  equipment?: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
  category?: string | null;
  images?: string[];
}

export interface ExerciseDbItem {
  id: string;
  name: string;
  category: string;
  level: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  images: string[];
  imageUrls: string[];
}

export interface CatalogExercise {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  restNotes: string;
  equipment: string;
  muscleGroup: string;
}

export interface CatalogWorkout {
  id: string;
  title: string;
  subtitle: string;
  category: 'Strength' | 'Cardio' | 'Stretching' | 'HIIT';
  tags: string[];
  durationMinutes: number;
  calories: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  equipment: string;
  coverImage: string;
  exercises: CatalogExercise[];
}

export interface WorkoutProfileExercise {
  id: string;
  userId: string;
  profileId: string;
  exerciseId?: string | null;
  exerciseName: string;
  category: string;
  equipment: string;
  sets: number;
  reps: string;
  restNotes: string | null;
  source: 'library' | 'scanner' | 'custom';
  sortOrder: number;
  createdAt: string;
}

export interface WorkoutProfile {
  id: string;
  userId: string;
  name: string;
  focusArea: string;
  description: string | null;
  color: string;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  exercises: WorkoutProfileExercise[];
}

export interface WorkoutLog {
  id: string;
  userId: string;
  profileId: string | null;
  title: string;
  logType: 'workout' | 'cardio';
  durationMinutes: number;
  caloriesBurned: number;
  notes: string | null;
  completedAt: string;
}

export interface UserPreferences {
  userId: string;
  fullName: string | null;
  dailyCalorieGoal: number;
  dailyWorkoutGoal: number;
  dailyMinutesGoal: number;
  uiStyle: 'glass' | 'solid';
}

export interface EquipmentScanExercise {
  name: string;
  targetMuscles: string;
  sets: number;
  reps: string;
  restNotes: string;
}

export interface EquipmentScanResult {
  equipmentName: string;
  category: string;
  adjustmentAndSafetyTips: string[];
  exercises: EquipmentScanExercise[];
}
