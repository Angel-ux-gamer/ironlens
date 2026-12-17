'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Dumbbell, Plus, Sparkles, X } from 'lucide-react';
import {
  buildExerciseImageUrl,
  formatLabel,
  getAlternativeExercises,
} from '@/lib/exercise-db';
import type { ExerciseDbItem } from '@/lib/types';

interface AlternativesSheetProps {
  sourceExercise: ExerciseDbItem | null;
  allExercises: ExerciseDbItem[];
  allowSwapInWorkout: boolean;
  onClose: () => void;
  onSwapInWorkout?: (alternative: ExerciseDbItem) => void;
  onAddToProfile: (alternative: ExerciseDbItem) => void;
  onSelectExercise?: (alternative: ExerciseDbItem) => void;
}

export function AlternativesSheet({
  sourceExercise,
  allExercises,
  allowSwapInWorkout,
  onClose,
  onSwapInWorkout,
  onAddToProfile,
  onSelectExercise,
}: AlternativesSheetProps) {
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');

  const alternatives = useMemo(() => {
    if (!sourceExercise) return [];
    return getAlternativeExercises(sourceExercise, allExercises, 24);
  }, [allExercises, sourceExercise]);

  const availableEquipmentTabs = useMemo(() => {
    const set = new Set<string>();
    for (const alt of alternatives) {
      set.add(alt.equipment);
    }
    return ['all', ...Array.from(set)];
  }, [alternatives]);

  const visibleAlternatives = useMemo(() => {
    if (equipmentFilter === 'all') return alternatives;
    return alternatives.filter((alt) => alt.equipment === equipmentFilter);
  }, [alternatives, equipmentFilter]);

  if (!sourceExercise) return null;

  const targetMuscle = formatLabel(sourceExercise.primaryMuscles[0] || 'Target Muscle');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alternatives-sheet-title"
    >
      <div className="il-modal-surface flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 p-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#2F9D8E]">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Alternatives · {targetMuscle}
            </p>
            <h2
              id="alternatives-sheet-title"
              className="mt-0.5 truncate text-lg font-extrabold text-[#1F2933]"
            >
              Swap {sourceExercise.name}
            </h2>
            <p className="text-xs font-medium text-[#52606D]">
              Showing {alternatives.length} matching {targetMuscle.toLowerCase()} exercises
              prioritizing different equipment.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alternatives sheet"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/5 text-[#52606D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Equipment Filter Chips */}
        {availableEquipmentTabs.length > 2 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-slate-200/60 px-4 py-2.5">
            {availableEquipmentTabs.map((eq) => {
              const active = equipmentFilter === eq;
              return (
                <button
                  key={eq}
                  type="button"
                  onClick={() => setEquipmentFilter(eq)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                    active
                      ? 'bg-[#2F9D8E] text-white'
                      : 'bg-black/5 text-[#52606D] hover:text-[#1F2933]'
                  }`}
                >
                  {eq === 'all' ? 'All Equipment' : formatLabel(eq)}
                </button>
              );
            })}
          </div>
        )}

        {/* Alternatives List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {visibleAlternatives.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-[#52606D]">
              No matching alternatives found for this equipment filter.
            </div>
          ) : (
            visibleAlternatives.map((alt) => {
              const thumb = alt.images[0] ? buildExerciseImageUrl(alt.images[0]) : null;
              const isDifferentEquipment = alt.equipment !== sourceExercise.equipment;

              return (
                <div
                  key={alt.id}
                  className="il-card-subtle flex flex-col gap-3 p-3"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectExercise?.(alt)}
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1"
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={alt.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Dumbbell className="h-6 w-6 text-[#2F9D8E]" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onSelectExercise?.(alt)}
                        className="text-left"
                      >
                        <p className="text-sm font-extrabold leading-snug text-[#1F2933]">
                          {alt.name}
                        </p>
                      </button>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            isDifferentEquipment
                              ? 'bg-[#F39C6B]/18 text-[#C2410C]'
                              : 'bg-slate-200/80 text-[#52606D]'
                          }`}
                        >
                          <Dumbbell className="h-3 w-3" />
                          {formatLabel(alt.equipment)}
                        </span>
                        <span className="rounded-full bg-[#2F9D8E]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#2F9D8E]">
                          {formatLabel(alt.level)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {allowSwapInWorkout && onSwapInWorkout && (
                      <button
                        type="button"
                        onClick={() => {
                          onSwapInWorkout(alt);
                          onClose();
                        }}
                        className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2F9D8E] px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578]"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        <span>Swap into Workout</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onAddToProfile(alt)}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition ${
                        allowSwapInWorkout
                          ? 'border border-slate-200 bg-white text-[#1F2933] hover:bg-slate-50'
                          : 'flex-1 bg-[#2F9D8E] text-white hover:bg-[#258578]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to My Profile</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
