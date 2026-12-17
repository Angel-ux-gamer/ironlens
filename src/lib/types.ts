export type AppTab = 'home' | 'explore' | 'scan' | 'profiles';

export type WorkoutCategory =
  | 'All'
  | 'Strength'
  | 'Cardio'
  | 'HIIT'
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Arms'
  | 'Core';

export interface CatalogExercise {
  name: string;
  sets: number;
  reps: string;
  restNotes: string;
  equipment: string;
  muscleGroup: Exclude<WorkoutCategory, 'All'>;
}

export interface CatalogWorkout {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<WorkoutCategory, 'All'>;
  tags: Exclude<WorkoutCategory, 'All'>[];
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
