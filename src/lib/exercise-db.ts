import type { ExerciseDbItem, ExerciseDbRaw } from './types';

export const EXERCISE_IMAGE_PREFIX =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

export const EXERCISE_IMAGE_FALLBACK_PREFIX =
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/';

const DATASET_URLS = [
  '/data/exercises.json',
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json',
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json',
];

let cachedExercises: ExerciseDbItem[] | null = null;
let inFlightPromise: Promise<ExerciseDbItem[]> | null = null;

export function buildExerciseImageUrl(relativePath: string, useFallback = false): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${useFallback ? EXERCISE_IMAGE_FALLBACK_PREFIX : EXERCISE_IMAGE_PREFIX}${clean}`;
}

export function formatLabel(raw: string | null | undefined): string {
  if (!raw) return 'General';
  return raw
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function mapRawExercise(raw: ExerciseDbRaw): ExerciseDbItem {
  const images = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  return {
    id: raw.id,
    name: raw.name,
    category: (raw.category || 'strength').toLowerCase(),
    level: (raw.level || 'beginner').toLowerCase(),
    equipment: (raw.equipment || 'body only').toLowerCase(),
    primaryMuscles: Array.isArray(raw.primaryMuscles)
      ? raw.primaryMuscles.map((m) => m.toLowerCase())
      : [],
    secondaryMuscles: Array.isArray(raw.secondaryMuscles)
      ? raw.secondaryMuscles.map((m) => m.toLowerCase())
      : [],
    instructions: Array.isArray(raw.instructions) ? raw.instructions.filter(Boolean) : [],
    images,
    imageUrls: images.map((p) => buildExerciseImageUrl(p, false)),
  };
}

export async function loadExerciseDatabase(): Promise<ExerciseDbItem[]> {
  if (cachedExercises) return cachedExercises;
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    for (const url of DATASET_URLS) {
      try {
        const response = await fetch(url, { cache: 'force-cache' });
        if (!response.ok) continue;
        const json = (await response.json()) as ExerciseDbRaw[];
        if (Array.isArray(json) && json.length > 0) {
          const mapped = json.map(mapRawExercise);
          cachedExercises = mapped;
          return mapped;
        }
      } catch {
        // Try next source URL
      }
    }
    throw new Error('Could not load the exercise database right now.');
  })();

  try {
    return await inFlightPromise;
  } catch (err) {
    inFlightPromise = null;
    throw err;
  }
}

export function getCachedExerciseById(
  exercises: ExerciseDbItem[],
  idOrName: string
): ExerciseDbItem | undefined {
  const lower = idOrName.toLowerCase();
  return (
    exercises.find((ex) => ex.id === idOrName) ||
    exercises.find((ex) => ex.name.toLowerCase() === lower)
  );
}

/**
 * Smart Automatic Alternatives:
 * Finds exercises sharing the same primaryMuscles[0], prioritizing different
 * equipment types (e.g. Barbell -> Dumbbell -> Machine -> Cable -> Body Only)
 * so users always get varied, practical equipment swaps first.
 */
export function getAlternativeExercises(
  source: ExerciseDbItem,
  allExercises: ExerciseDbItem[],
  limit = 12
): ExerciseDbItem[] {
  const targetMuscle = source.primaryMuscles[0];
  if (!targetMuscle) return [];

  const matches = allExercises.filter(
    (ex) => ex.id !== source.id && ex.primaryMuscles[0] === targetMuscle
  );

  const differentEquip: ExerciseDbItem[] = [];
  const sameEquip: ExerciseDbItem[] = [];

  for (const item of matches) {
    if (item.equipment !== source.equipment) {
      differentEquip.push(item);
    } else {
      sameEquip.push(item);
    }
  }

  // Round-robin across distinct equipment types so users see Barbell, Dumbbell,
  // Machine, Cable, Bodyweight options near the top instead of 10 of one kind.
  const buckets = new Map<string, ExerciseDbItem[]>();
  for (const item of differentEquip) {
    const list = buckets.get(item.equipment) ?? [];
    list.push(item);
    buckets.set(item.equipment, list);
  }

  const prioritized: ExerciseDbItem[] = [];
  const bucketLists = Array.from(buckets.values());
  let round = 0;
  while (prioritized.length < limit) {
    let addedInRound = false;
    for (const list of bucketLists) {
      if (round < list.length) {
        prioritized.push(list[round]);
        addedInRound = true;
        if (prioritized.length >= limit) break;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  for (const item of sameEquip) {
    if (prioritized.length >= limit) break;
    prioritized.push(item);
  }

  return prioritized;
}
