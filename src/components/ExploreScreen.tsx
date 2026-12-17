'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { WORKOUT_CATALOG, WORKOUT_FILTERS } from '@/lib/workouts-catalog';
import type { CatalogExercise, CatalogWorkout, WorkoutCategory } from '@/lib/types';
import type { ExerciseDraft } from './AddToProfileModal';

interface ExploreScreenProps {
  onStartWorkout: (workout: CatalogWorkout) => void;
  onAddExerciseToProfile: (draft: ExerciseDraft) => void;
}

export function ExploreScreen({
  onStartWorkout,
  onAddExerciseToProfile,
}: ExploreScreenProps) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<WorkoutCategory>('All');
  const [selectedWorkout, setSelectedWorkout] = useState<CatalogWorkout | null>(null);

  const filteredWorkouts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORKOUT_CATALOG.filter((workout) => {
      const matchesFilter =
        activeFilter === 'All' ||
        workout.category === activeFilter ||
        workout.tags.includes(activeFilter);

      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        workout.title.toLowerCase().includes(q) ||
        workout.equipment.toLowerCase().includes(q) ||
        workout.category.toLowerCase().includes(q) ||
        workout.exercises.some((ex) => ex.name.toLowerCase().includes(q))
      );
    });
  }, [activeFilter, query]);

  const handleAddExercise = (ex: CatalogExercise) => {
    onAddExerciseToProfile({
      exerciseName: ex.name,
      category: ex.muscleGroup,
      equipment: ex.equipment,
      sets: ex.sets,
      reps: ex.reps,
      restNotes: ex.restNotes,
      source: 'library',
    });
  };

  if (selectedWorkout) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedWorkout(null)}
          className="il-card inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-extrabold text-[#1F2933]"
        >
          <ArrowLeft className="h-4 w-4 text-[#2F9D8E]" strokeWidth={2.5} />
          <span>Back to Explore</span>
        </button>

        {/* Hero Image */}
        <div className="il-card overflow-hidden">
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            <Image
              src={selectedWorkout.coverImage}
              alt={selectedWorkout.title}
              fill
              unoptimized
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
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

          {/* Stats Row */}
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

        {/* Equipment Tag */}
        <div className="il-card flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Dumbbell className="h-5 w-5 text-[#2F9D8E]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
                Required Equipment
              </p>
              <p className="text-sm font-extrabold text-[#1F2933]">{selectedWorkout.equipment}</p>
            </div>
          </div>
        </div>

        {/* Exercises List */}
        <section className="il-card p-4">
          <h2 className="mb-3 text-sm font-extrabold text-[#1F2933]">
            Exercises ({selectedWorkout.exercises.length})
          </h2>
          <div className="space-y-2.5">
            {selectedWorkout.exercises.map((ex, idx) => (
              <div
                key={`${ex.name}-${idx}`}
                className="il-card-subtle flex items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#1F2933]">{ex.name}</p>
                  <p className="mt-0.5 text-xs font-bold text-[#2F9D8E]">
                    {ex.sets} sets × {ex.reps}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#52606D]">{ex.restNotes}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddExercise(ex)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full bg-[#2F9D8E]/15 px-3 text-xs font-extrabold text-[#2F9D8E] transition hover:bg-[#2F9D8E] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  <span>Add</span>
                </button>
              </div>
            ))}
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
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#2F9D8E]">
          Workouts &amp; Cardio
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2933]">Explore</h1>
      </header>

      {/* Pill Search Bar */}
      <div className="il-card flex items-center gap-2.5 rounded-full px-4 py-2">
        <Search className="h-5 w-5 shrink-0 text-[#52606D]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search workouts, muscles, equipment..."
          aria-label="Search workouts"
          className="min-h-[40px] w-full bg-transparent text-sm font-semibold text-[#1F2933] placeholder:text-[#52606D]/70 focus:outline-none"
        />
      </div>

      {/* Horizontal Filter Pills */}
      <div
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Workout category filters"
      >
        {WORKOUT_FILTERS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(filter)}
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-extrabold transition ${
                isActive
                  ? 'bg-[#2F9D8E] text-white shadow-sm'
                  : 'il-card text-[#52606D] hover:text-[#1F2933]'
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Workout Cards */}
      {filteredWorkouts.length === 0 ? (
        <div className="il-card p-8 text-center">
          <p className="text-base font-extrabold text-[#1F2933]">No matching workouts found</p>
          <p className="mt-1 text-xs font-medium text-[#52606D]">
            Try clearing your search or choosing another filter pill.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredWorkouts.map((workout) => (
            <button
              key={workout.id}
              type="button"
              onClick={() => setSelectedWorkout(workout)}
              className="il-card group block w-full overflow-hidden text-left transition active:scale-99"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <Image
                  src={workout.coverImage}
                  alt={workout.title}
                  fill
                  unoptimized
                  className="object-cover transition duration-300 group-hover:scale-103"
                />
                <span className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-[11px] font-extrabold text-white">
                  {workout.category}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-[#F39C6B] px-3 py-1 text-[11px] font-extrabold text-white">
                  {workout.calories} kcal
                </span>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#1F2933]">{workout.title}</h2>
                  <span className="shrink-0 rounded-full bg-[#2F9D8E]/15 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-[#2F9D8E]">
                    {workout.durationMinutes} min
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#52606D]">{workout.subtitle}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-[#52606D]">
                  <span className="flex items-center gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5 text-[#2F9D8E]" />
                    {workout.equipment}
                  </span>
                  <span>{workout.level}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
