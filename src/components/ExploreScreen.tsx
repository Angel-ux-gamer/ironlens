'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronDown,
  Clock,
  Dumbbell,
  Flame,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  EXERCISE_IMAGE_FALLBACK_PREFIX,
  EXERCISE_IMAGE_PREFIX,
  buildExerciseImageUrl,
  formatLabel,
  getCachedExerciseById,
} from '@/lib/exercise-db';
import { EXPLORE_CATEGORY_FILTERS, WORKOUT_CATALOG } from '@/lib/workouts-catalog';
import type { CatalogExercise, CatalogWorkout, ExerciseDbItem } from '@/lib/types';
import type { ExerciseDraft } from './AddToProfileModal';
import { ExerciseAnimator } from './ExerciseAnimator';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { AlternativesSheet } from './AlternativesSheet';

interface ExploreScreenProps {
  exercisesDb: ExerciseDbItem[];
  isLoadingDb: boolean;
  dbError: string | null;
  onStartWorkout: (workout: CatalogWorkout) => void;
  onAddExerciseToProfile: (draft: ExerciseDraft) => void;
}

function WorkoutCoverImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  if (stage === 'failed') {
    return null;
  }

  const resolvedSrc =
    stage === 'fallback' && src.startsWith(EXERCISE_IMAGE_PREFIX)
      ? src.replace(EXERCISE_IMAGE_PREFIX, EXERCISE_IMAGE_FALLBACK_PREFIX)
      : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (stage === 'primary' && src.startsWith(EXERCISE_IMAGE_PREFIX)) {
          setStage('fallback');
        } else {
          setStage('failed');
        }
      }}
      className={className}
    />
  );
}

export function ExploreScreen({
  exercisesDb,
  isLoadingDb,
  dbError,
  onStartWorkout,
  onAddExerciseToProfile,
}: ExploreScreenProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [muscleFilter, setMuscleFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(24);

  // Workout Detail state (supports live exercise swapping)
  const [selectedWorkout, setSelectedWorkout] = useState<CatalogWorkout | null>(null);
  const [activeWorkoutExerciseIdx, setActiveWorkoutExerciseIdx] = useState(0);

  // Exercise Detail modal & Smart Alternatives bottom sheet
  const [detailExercise, setDetailExercise] = useState<ExerciseDbItem | null>(null);
  const [swapTarget, setSwapTarget] = useState<{
    exercise: ExerciseDbItem;
    workoutExerciseIdx: number | null;
  } | null>(null);

  const muscleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of exercisesDb) {
      for (const m of ex.primaryMuscles) set.add(m);
    }
    return Array.from(set).sort();
  }, [exercisesDb]);

  const equipmentOptions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of exercisesDb) {
      if (ex.equipment) set.add(ex.equipment);
    }
    return Array.from(set).sort();
  }, [exercisesDb]);

  const filteredGuidedWorkouts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORKOUT_CATALOG.filter((w) => {
      const catMatch =
        categoryFilter === 'All' ||
        w.category.toLowerCase() === categoryFilter.toLowerCase();
      if (!catMatch) return false;
      if (!q && muscleFilter === 'all' && equipmentFilter === 'all') return true;
      return (
        (!q ||
          w.title.toLowerCase().includes(q) ||
          w.equipment.toLowerCase().includes(q) ||
          w.exercises.some((ex) => ex.name.toLowerCase().includes(q))) &&
        (muscleFilter === 'all' ||
          w.exercises.some((ex) => ex.muscleGroup.toLowerCase() === muscleFilter)) &&
        (equipmentFilter === 'all' ||
          w.exercises.some((ex) => ex.equipment.toLowerCase() === equipmentFilter))
      );
    });
  }, [categoryFilter, equipmentFilter, muscleFilter, query]);

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    const catLower = categoryFilter.toLowerCase();

    return exercisesDb.filter((ex) => {
      if (categoryFilter !== 'All' && ex.category !== catLower) return false;
      if (
        muscleFilter !== 'all' &&
        !ex.primaryMuscles.includes(muscleFilter) &&
        !ex.secondaryMuscles.includes(muscleFilter)
      ) {
        return false;
      }
      if (equipmentFilter !== 'all' && ex.equipment !== equipmentFilter) return false;
      if (!q) return true;

      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => m.includes(q)) ||
        ex.category.includes(q)
      );
    });
  }, [categoryFilter, equipmentFilter, exercisesDb, muscleFilter, query]);

  const handleAddCatalogExercise = (ex: CatalogExercise) => {
    onAddExerciseToProfile({
      exerciseName: ex.name,
      category: formatLabel(ex.muscleGroup),
      equipment: formatLabel(ex.equipment),
      sets: ex.sets,
      reps: ex.reps,
      restNotes: ex.restNotes,
      source: 'library',
    });
  };

  const handleAddDbExercise = (ex: ExerciseDbItem) => {
    onAddExerciseToProfile({
      exerciseName: ex.name,
      category: formatLabel(ex.primaryMuscles[0] || ex.category),
      equipment: formatLabel(ex.equipment),
      sets: ex.category === 'cardio' ? 1 : 3,
      reps: ex.category === 'cardio' ? '15 min' : ex.category === 'stretching' ? '45s' : '10-12',
      restNotes:
        ex.category === 'stretching'
          ? 'Breathe slowly · hold stretch without bouncing'
          : '60s rest · controlled tempo',
      source: 'library',
    });
  };

  const handleSwapWorkoutExercise = (workoutIdx: number, alt: ExerciseDbItem) => {
    setSelectedWorkout((prev) => {
      if (!prev) return prev;
      const nextExercises = prev.exercises.map((item, idx) => {
        if (idx !== workoutIdx) return item;
        return {
          ...item,
          exerciseId: alt.id,
          name: alt.name,
          equipment: alt.equipment,
          muscleGroup: alt.primaryMuscles[0] || item.muscleGroup,
        };
      });
      return { ...prev, exercises: nextExercises };
    });
    setActiveWorkoutExerciseIdx(workoutIdx);
  };

  // --- WORKOUT DETAIL VIEW ---
  if (selectedWorkout) {
    const activeRow =
      selectedWorkout.exercises[activeWorkoutExerciseIdx] ?? selectedWorkout.exercises[0];
    const activeDbExercise = activeRow
      ? getCachedExerciseById(exercisesDb, activeRow.exerciseId) ??
        getCachedExerciseById(exercisesDb, activeRow.name)
      : undefined;

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setSelectedWorkout(null);
            setActiveWorkoutExerciseIdx(0);
          }}
          className="il-card inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-extrabold text-[#1F2933]"
        >
          <ArrowLeft className="h-4 w-4 text-[#2F9D8E]" strokeWidth={2.5} />
          <span>Back to Explore</span>
        </button>

        {/* Hero Image + Stats Row */}
        <div className="il-card overflow-hidden">
          <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#2F9D8E] to-[#1A5C53]">
            <WorkoutCoverImage
              key={selectedWorkout.coverImage}
              src={selectedWorkout.coverImage}
              alt={selectedWorkout.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="inline-block rounded-full bg-[#2F9D8E] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                {selectedWorkout.category}
              </span>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                {selectedWorkout.title}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-white/85">
                {selectedWorkout.subtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-200/70 p-4 text-center">
            <div>
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#52606D]">
                <Clock className="h-3.5 w-3.5 text-[#2F9D8E]" />
                Duration
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#1F2933]">
                {selectedWorkout.durationMinutes} min
              </p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#52606D]">
                <Flame className="h-3.5 w-3.5 text-[#F39C6B]" />
                Calories
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#F39C6B]">
                {selectedWorkout.calories} kcal
              </p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#52606D]">
                <Sparkles className="h-3.5 w-3.5 text-[#2F9D8E]" />
                Level
              </p>
              <p className="mt-0.5 text-base font-extrabold text-[#1F2933]">
                {selectedWorkout.level}
              </p>
            </div>
          </div>
        </div>

        {/* Live 2-Frame ExerciseAnimator inside Workout Detail View */}
        {activeDbExercise && (
          <section className="il-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F9D8E]">
                  Form Preview · Exercise {activeWorkoutExerciseIdx + 1}
                </p>
                <h2 className="text-base font-extrabold text-[#1F2933]">
                  {activeDbExercise.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailExercise(activeDbExercise)}
                className="rounded-full bg-[#2F9D8E]/12 px-3 py-1.5 text-[11px] font-extrabold text-[#2F9D8E]"
              >
                Instructions
              </button>
            </div>
            <ExerciseAnimator key={activeDbExercise.id} exercise={activeDbExercise} compact />
          </section>
        )}

        {/* Exercises List with Swap & Add */}
        <section className="il-card p-4">
          <h2 className="mb-3 text-sm font-extrabold text-[#1F2933]">
            Exercises ({selectedWorkout.exercises.length})
          </h2>
          <div className="space-y-2.5">
            {selectedWorkout.exercises.map((ex, idx) => {
              const dbMatch =
                getCachedExerciseById(exercisesDb, ex.exerciseId) ??
                getCachedExerciseById(exercisesDb, ex.name);
              const isSelectedRow = idx === activeWorkoutExerciseIdx;

              return (
                <div
                  key={`${ex.exerciseId}-${idx}`}
                  className={`il-card-subtle p-3.5 transition ${
                    isSelectedRow ? 'ring-2 ring-[#2F9D8E]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutExerciseIdx(idx)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F9D8E] text-[10px] font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <p className="truncate text-sm font-extrabold text-[#1F2933]">{ex.name}</p>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#2F9D8E]">
                        {ex.sets} sets × {ex.reps} ·{' '}
                        <span className="text-[#52606D]">{formatLabel(ex.equipment)}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#52606D]">
                        {ex.restNotes}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddCatalogExercise(ex)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#2F9D8E]/15 px-3 text-xs font-extrabold text-[#2F9D8E] transition hover:bg-[#2F9D8E] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                      <span>Add</span>
                    </button>
                  </div>

                  {/* Row Actions: Preview Animation + See Alternatives / Swap */}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveWorkoutExerciseIdx(idx);
                        if (dbMatch) setDetailExercise(dbMatch);
                      }}
                      className="rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1F2933] shadow-2xs"
                    >
                      Animate &amp; Guide
                    </button>

                    {dbMatch && (
                      <button
                        type="button"
                        onClick={() =>
                          setSwapTarget({ exercise: dbMatch, workoutExerciseIdx: idx })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-[#F39C6B]/18 px-3 py-1.5 text-[11px] font-extrabold text-[#C2410C] transition hover:bg-[#F39C6B] hover:text-white"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        <span>See Alternatives / Swap</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Full-Width Teal Start Workout Button */}
        <button
          type="button"
          onClick={() => onStartWorkout(selectedWorkout)}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-3xl bg-[#2F9D8E] px-6 text-base font-extrabold text-white shadow-lg transition hover:bg-[#258578] active:scale-98"
        >
          <Play className="h-5 w-5" strokeWidth={2.5} />
          <span>Start Workout</span>
        </button>

        {/* Modals inside Workout Detail */}
        <ExerciseDetailModal
          exercise={detailExercise}
          onClose={() => setDetailExercise(null)}
          onOpenAlternatives={(ex) => {
            setDetailExercise(null);
            setSwapTarget({ exercise: ex, workoutExerciseIdx: activeWorkoutExerciseIdx });
          }}
          onAddToProfile={(ex) => {
            setDetailExercise(null);
            handleAddDbExercise(ex);
          }}
        />

        <AlternativesSheet
          key={swapTarget?.exercise.id ?? 'none'}
          sourceExercise={swapTarget?.exercise ?? null}
          allExercises={exercisesDb}
          allowSwapInWorkout={swapTarget?.workoutExerciseIdx !== null}
          onClose={() => setSwapTarget(null)}
          onSwapInWorkout={(alt) => {
            if (swapTarget?.workoutExerciseIdx !== null && swapTarget?.workoutExerciseIdx !== undefined) {
              handleSwapWorkoutExercise(swapTarget.workoutExerciseIdx, alt);
            }
          }}
          onAddToProfile={(alt) => handleAddDbExercise(alt)}
          onSelectExercise={(alt) => {
            setSwapTarget(null);
            setDetailExercise(alt);
          }}
        />
      </div>
    );
  }

  // --- EXPLORE MAIN VIEW ---
  const displayedExercises = filteredExercises.slice(0, visibleCount);

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#2F9D8E]">
          Workouts, Cardio &amp; 887+ Exercises
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2933]">Explore</h1>
      </header>

      {/* Instant Search Bar in Frosted Pill */}
      <div className="il-pill flex items-center gap-2.5 rounded-full px-4 py-2">
        <Search className="h-5 w-5 shrink-0 text-[#475569]" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(24);
          }}
          placeholder="Search exercises, muscles, equipment..."
          aria-label="Search exercises and workouts"
          className="min-h-[40px] w-full bg-transparent text-sm font-semibold text-[#141A21] placeholder:text-[#475569]/75 focus:outline-none"
        />
      </div>

      {/* Category Filter Pills (All, Strength, Cardio, Stretching) */}
      <div
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Category filters"
      >
        {EXPLORE_CATEGORY_FILTERS.map((cat) => {
          const isActive = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setCategoryFilter(cat);
                setVisibleCount(24);
              }}
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-extrabold transition ${
                isActive
                  ? 'bg-[#2F9D8E] text-white shadow-[0_6px_18px_rgba(47,157,142,0.3)]'
                  : 'il-pill text-[#475569] hover:text-[#141A21]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Muscle Group & Equipment Selectors */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="il-pill relative rounded-full">
          <label htmlFor="explore-muscle-filter" className="sr-only">
            Muscle Group
          </label>
          <select
            id="explore-muscle-filter"
            value={muscleFilter}
            onChange={(e) => {
              setMuscleFilter(e.target.value);
              setVisibleCount(24);
            }}
            className="min-h-[44px] w-full appearance-none rounded-full bg-transparent pl-4 pr-9 text-xs font-extrabold text-[#141A21] focus:outline-none"
          >
            <option value="all">All Muscle Groups</option>
            {muscleOptions.map((m) => (
              <option key={m} value={m}>
                {formatLabel(m)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
            strokeWidth={2.3}
          />
        </div>

        <div className="il-pill relative rounded-full">
          <label htmlFor="explore-equipment-filter" className="sr-only">
            Equipment
          </label>
          <select
            id="explore-equipment-filter"
            value={equipmentFilter}
            onChange={(e) => {
              setEquipmentFilter(e.target.value);
              setVisibleCount(24);
            }}
            className="min-h-[44px] w-full appearance-none rounded-full bg-transparent pl-4 pr-9 text-xs font-extrabold text-[#141A21] focus:outline-none"
          >
            <option value="all">All Equipment</option>
            {equipmentOptions.map((eq) => (
              <option key={eq} value={eq}>
                {formatLabel(eq)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
            strokeWidth={2.3}
          />
        </div>
      </div>

      {/* Guided Workouts Strip */}
      {filteredGuidedWorkouts.length > 0 && (
        <section aria-label="Guided Workouts">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <h2 className="text-sm font-extrabold text-[#1F2933]">Guided Workouts</h2>
            <span className="text-[11px] font-bold text-[#2F9D8E]">
              {filteredGuidedWorkouts.length} programs
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 pr-4 -mx-4 px-4 snap-x snap-mandatory no-scrollbar">
            {filteredGuidedWorkouts.map((workout) => (
              <button
                key={workout.id}
                type="button"
                onClick={() => {
                  setSelectedWorkout(workout);
                  setActiveWorkoutExerciseIdx(0);
                }}
                className="glass-card group w-[240px] shrink-0 snap-start overflow-hidden rounded-3xl text-left transition active:scale-98"
              >
                <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-[#2F9D8E] to-[#1A5C53]">
                  <WorkoutCoverImage
                    src={workout.coverImage}
                    alt={workout.title}
                    className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-md">
                    {workout.category}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white backdrop-blur-md">
                    {workout.calories} kcal · {workout.durationMinutes}m
                  </span>
                </div>
                <div className="p-3.5">
                  <h3 className="truncate text-sm font-extrabold text-[#141A21]">{workout.title}</h3>
                  <p className="mt-1 truncate text-[11px] font-medium text-[#475569]">
                    {workout.durationMinutes} min · {workout.equipment}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Full free-exercise-db Exercise Library */}
      <section aria-label="Exercise Library" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-extrabold text-[#1F2933]">Exercise Library</h2>
          <span className="text-[11px] font-bold tabular-nums text-[#52606D]">
            {isLoadingDb ? 'Loading…' : `${filteredExercises.length} exercises`}
          </span>
        </div>

        {dbError && (
          <div className="il-card p-4 text-xs font-bold text-red-600">{dbError}</div>
        )}

        {isLoadingDb ? (
          <div className="il-card flex items-center justify-center gap-2 p-8 text-xs font-bold text-[#52606D]">
            <Loader2 className="h-5 w-5 animate-spin text-[#2F9D8E]" />
            <span>Loading exercise library…</span>
          </div>
        ) : displayedExercises.length === 0 ? (
          <div className="il-card p-8 text-center">
            <p className="text-sm font-extrabold text-[#1F2933]">No matching exercises</p>
            <p className="mt-1 text-xs font-medium text-[#52606D]">
              Try resetting your muscle or equipment filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('All');
                setMuscleFilter('all');
                setEquipmentFilter('all');
              }}
              className="mt-3 rounded-full bg-[#2F9D8E] px-4 py-2 text-xs font-extrabold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {displayedExercises.map((ex) => {
                const thumb = ex.images[0] ? buildExerciseImageUrl(ex.images[0]) : null;
                return (
                  <div
                    key={ex.id}
                    className="il-card flex items-center gap-3 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailExercise(ex)}
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/5 bg-white"
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={ex.name}
                          loading="lazy"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <Dumbbell className="h-6 w-6 text-[#2F9D8E]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailExercise(ex)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-extrabold text-[#1F2933]">{ex.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {ex.primaryMuscles[0] && (
                          <span className="rounded-full bg-[#EF4444]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                            {formatLabel(ex.primaryMuscles[0])}
                          </span>
                        )}
                        <span className="rounded-full bg-[#2F9D8E]/12 px-2 py-0.5 text-[10px] font-bold text-[#2F9D8E]">
                          {formatLabel(ex.equipment)}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddDbExercise(ex)}
                      aria-label={`Add ${ex.name} to profile`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2F9D8E]/15 text-[#2F9D8E] transition hover:bg-[#2F9D8E] hover:text-white"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.6} />
                    </button>
                  </div>
                );
              })}
            </div>

            {visibleCount < filteredExercises.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="il-card flex min-h-[48px] w-full items-center justify-center text-xs font-extrabold text-[#2F9D8E]"
              >
                Load More ({filteredExercises.length - visibleCount} remaining)
              </button>
            )}
          </>
        )}
      </section>

      {/* Exercise Detail Modal */}
      <ExerciseDetailModal
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
        onOpenAlternatives={(ex) => {
          setDetailExercise(null);
          setSwapTarget({ exercise: ex, workoutExerciseIdx: null });
        }}
        onAddToProfile={(ex) => {
          setDetailExercise(null);
          handleAddDbExercise(ex);
        }}
      />

      {/* Smart Alternatives Bottom Sheet */}
      <AlternativesSheet
        key={swapTarget?.exercise.id ?? 'none'}
        sourceExercise={swapTarget?.exercise ?? null}
        allExercises={exercisesDb}
        allowSwapInWorkout={false}
        onClose={() => setSwapTarget(null)}
        onAddToProfile={(alt) => handleAddDbExercise(alt)}
        onSelectExercise={(alt) => {
          setSwapTarget(null);
          setDetailExercise(alt);
        }}
      />
    </div>
  );
}
