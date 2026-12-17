'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  const [openDropdown, setOpenDropdown] = useState<'muscle' | 'equipment' | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(24);

  useEffect(() => {
    if (!openDropdown) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown]);

  const [selectedWorkout, setSelectedWorkout] = useState<CatalogWorkout | null>(null);
  const [activeWorkoutExerciseIdx, setActiveWorkoutExerciseIdx] = useState(0);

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
      exerciseId: ex.exerciseId,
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
      exerciseId: ex.id,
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
          className="il-pill inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-bold text-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4 text-teal-300" strokeWidth={2.5} />
          <span>Back to Explore</span>
        </button>

        {/* Hero Image + Stats Row */}
        <div className="glass-card overflow-hidden">
          <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#0F2E2E] to-[#141820]">
            <WorkoutCoverImage
              key={selectedWorkout.coverImage}
              src={selectedWorkout.coverImage}
              alt={selectedWorkout.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="inline-block rounded-full border border-teal-300/35 bg-teal-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200 backdrop-blur-md">
                {selectedWorkout.category}
              </span>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                {selectedWorkout.title}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-white/80">
                {selectedWorkout.subtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/10 px-2 py-4 text-center">
            <div className="px-1.5">
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#64748B]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                Duration
              </p>
              <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#F8FAFC]">
                {selectedWorkout.durationMinutes} min
              </p>
            </div>
            <div className="px-1.5">
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#64748B]">
                <Flame className="h-3.5 w-3.5 shrink-0 text-[#F39C6B]" />
                Calories
              </p>
              <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#F39C6B]">
                {selectedWorkout.calories} kcal
              </p>
            </div>
            <div className="px-1.5">
              <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#64748B]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                Level
              </p>
              <p className="mt-0.5 truncate text-sm font-extrabold text-[#F8FAFC]">
                {selectedWorkout.level}
              </p>
            </div>
          </div>
        </div>

        {/* Live 2-Frame ExerciseAnimator inside Workout Detail View */}
        {activeDbExercise && (
          <section className="glass-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-300">
                  Form Preview · Exercise {activeWorkoutExerciseIdx + 1}
                </p>
                <h2 className="text-base font-extrabold text-[#F8FAFC]">
                  {activeDbExercise.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailExercise(activeDbExercise)}
                className="il-btn-teal px-3 py-1.5 text-[11px] font-bold"
              >
                Instructions
              </button>
            </div>
            <ExerciseAnimator key={activeDbExercise.id} exercise={activeDbExercise} compact />
          </section>
        )}

        {/* Exercises List with Swap & Add */}
        <section className="glass-card p-4">
          <h2 className="mb-3 text-sm font-extrabold text-[#F8FAFC]">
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
                    isSelectedRow ? 'ring-1 ring-teal-300/60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutExerciseIdx(idx)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#0B0D10]">
                          {idx + 1}
                        </span>
                        <p className="truncate text-sm font-extrabold text-[#F8FAFC]">{ex.name}</p>
                      </div>
                      <p className="mt-1 text-xs font-bold text-teal-300">
                        {ex.sets} sets × {ex.reps} ·{' '}
                        <span className="text-[#94A3B8]">{formatLabel(ex.equipment)}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                        {ex.restNotes}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddCatalogExercise(ex)}
                      className="il-btn-teal inline-flex min-h-[36px] shrink-0 items-center gap-1 px-3 text-xs font-bold"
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
                      className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-[#F8FAFC] transition hover:bg-white/15"
                    >
                      Animate &amp; Guide
                    </button>

                    {dbMatch && (
                      <button
                        type="button"
                        onClick={() =>
                          setSwapTarget({ exercise: dbMatch, workoutExerciseIdx: idx })
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[#F39C6B]/30 bg-[#F39C6B]/15 px-3 py-1.5 text-[11px] font-bold text-[#F39C6B] transition hover:bg-[#F39C6B]/25"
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

        {/* Full-Width High-Contrast Start Workout Button */}
        <button
          type="button"
          onClick={() => onStartWorkout(selectedWorkout)}
          className="il-btn-primary flex min-h-[54px] w-full items-center justify-center gap-2 px-6 text-base"
        >
          <Play className="h-5 w-5" strokeWidth={2.5} />
          <span>Start Workout</span>
        </button>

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
        <p className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
          Workouts, Cardio &amp; 887+ Exercises
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">Explore</h1>
      </header>

      {/* Instant Search Bar in Translucent Dark Well */}
      <div className="il-input flex items-center gap-2.5 rounded-full px-4 py-1.5">
        <Search className="h-5 w-5 shrink-0 text-[#94A3B8]" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(24);
          }}
          placeholder="Search exercises, muscles, equipment..."
          aria-label="Search exercises and workouts"
          className="min-h-[40px] w-full bg-transparent text-sm font-semibold text-[#F8FAFC] placeholder:text-white/35 focus:outline-none"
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
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-bold transition ${
                isActive
                  ? 'il-segmented-active text-white'
                  : 'il-pill text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Muscle Group & Equipment Custom Frosted Dropdowns */}
      <div ref={dropdownContainerRef} className="relative z-20 grid grid-cols-2 gap-2.5">
        {/* Muscle Group Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openDropdown === 'muscle'}
            onClick={() =>
              setOpenDropdown((prev) => (prev === 'muscle' ? null : 'muscle'))
            }
            className="il-pill flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full pl-4 pr-3.5 text-left text-xs font-bold text-[#F8FAFC]"
          >
            <span className="truncate">
              {muscleFilter === 'all' ? 'All Muscle Groups' : formatLabel(muscleFilter)}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                openDropdown === 'muscle' ? 'rotate-180' : ''
              }`}
              strokeWidth={2.3}
            />
          </button>

          {openDropdown === 'muscle' && (
            <div
              role="listbox"
              aria-label="Muscle Group"
              className="il-modal-surface absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto p-1.5"
            >
              <button
                type="button"
                role="option"
                aria-selected={muscleFilter === 'all'}
                onClick={() => {
                  setMuscleFilter('all');
                  setVisibleCount(24);
                  setOpenDropdown(null);
                }}
                className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  muscleFilter === 'all'
                    ? 'bg-white/15 text-white'
                    : 'text-[#94A3B8] hover:bg-white/10 hover:text-white'
                }`}
              >
                All Muscle Groups
              </button>
              {muscleOptions.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="option"
                  aria-selected={muscleFilter === m}
                  onClick={() => {
                    setMuscleFilter(m);
                    setVisibleCount(24);
                    setOpenDropdown(null);
                  }}
                  className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                    muscleFilter === m
                      ? 'bg-white/15 text-white'
                      : 'text-[#94A3B8] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {formatLabel(m)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Equipment Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openDropdown === 'equipment'}
            onClick={() =>
              setOpenDropdown((prev) => (prev === 'equipment' ? null : 'equipment'))
            }
            className="il-pill flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full pl-4 pr-3.5 text-left text-xs font-bold text-[#F8FAFC]"
          >
            <span className="truncate">
              {equipmentFilter === 'all' ? 'All Equipment' : formatLabel(equipmentFilter)}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                openDropdown === 'equipment' ? 'rotate-180' : ''
              }`}
              strokeWidth={2.3}
            />
          </button>

          {openDropdown === 'equipment' && (
            <div
              role="listbox"
              aria-label="Equipment"
              className="il-modal-surface absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto p-1.5"
            >
              <button
                type="button"
                role="option"
                aria-selected={equipmentFilter === 'all'}
                onClick={() => {
                  setEquipmentFilter('all');
                  setVisibleCount(24);
                  setOpenDropdown(null);
                }}
                className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  equipmentFilter === 'all'
                    ? 'bg-white/15 text-white'
                    : 'text-[#94A3B8] hover:bg-white/10 hover:text-white'
                }`}
              >
                All Equipment
              </button>
              {equipmentOptions.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  role="option"
                  aria-selected={equipmentFilter === eq}
                  onClick={() => {
                    setEquipmentFilter(eq);
                    setVisibleCount(24);
                    setOpenDropdown(null);
                  }}
                  className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                    equipmentFilter === eq
                      ? 'bg-white/15 text-white'
                      : 'text-[#94A3B8] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {formatLabel(eq)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Guided Workouts Strip */}
      {filteredGuidedWorkouts.length > 0 && (
        <section aria-label="Guided Workouts">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <h2 className="text-sm font-extrabold text-[#F8FAFC]">Guided Workouts</h2>
            <span className="text-[11px] font-bold text-teal-300">
              {filteredGuidedWorkouts.length} programs
            </span>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 pr-4 no-scrollbar">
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
                <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-[#0F2E2E] to-[#141820]">
                  <WorkoutCoverImage
                    src={workout.coverImage}
                    alt={workout.title}
                    className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                    {workout.category}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[10px] font-bold tabular-nums text-white backdrop-blur-md">
                    {workout.calories} kcal · {workout.durationMinutes}m
                  </span>
                </div>
                <div className="p-3.5">
                  <h3 className="truncate text-sm font-extrabold text-[#F8FAFC]">
                    {workout.title}
                  </h3>
                  <p className="mt-1 truncate text-[11px] font-medium text-[#94A3B8]">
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
          <h2 className="text-sm font-extrabold text-[#F8FAFC]">Exercise Library</h2>
          <span className="text-[11px] font-bold tabular-nums text-[#94A3B8]">
            {isLoadingDb ? 'Loading…' : `${filteredExercises.length} exercises`}
          </span>
        </div>

        {dbError && (
          <div className="glass-card border-red-400/30 p-4 text-xs font-bold text-red-300">
            {dbError}
          </div>
        )}

        {isLoadingDb ? (
          <div className="glass-card flex items-center justify-center gap-2 p-8 text-xs font-bold text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-teal-300" />
            <span>Loading exercise library…</span>
          </div>
        ) : displayedExercises.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <p className="text-sm font-extrabold text-[#F8FAFC]">No matching exercises</p>
            <p className="mt-1 text-xs font-medium text-[#94A3B8]">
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
              className="il-btn-primary mt-3 px-4 py-2 text-xs"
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
                    className="glass-card flex items-center gap-3 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailExercise(ex)}
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white"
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
                      <p className="truncate text-sm font-extrabold text-[#F8FAFC]">{ex.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {ex.primaryMuscles[0] && (
                          <span className="rounded-full border border-rose-400/25 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                            {formatLabel(ex.primaryMuscles[0])}
                          </span>
                        )}
                        <span className="rounded-full border border-teal-300/25 bg-teal-400/15 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                          {formatLabel(ex.equipment)}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddDbExercise(ex)}
                      aria-label={`Add ${ex.name} to profile`}
                      className="il-btn-teal flex h-10 w-10 shrink-0 items-center justify-center"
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
                className="il-pill flex min-h-[48px] w-full items-center justify-center rounded-full text-xs font-extrabold text-teal-200"
              >
                Load More ({filteredExercises.length - visibleCount} remaining)
              </button>
            )}
          </>
        )}
      </section>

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
