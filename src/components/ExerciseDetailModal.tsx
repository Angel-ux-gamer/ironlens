'use client';

import { ArrowLeftRight, ListOrdered, Plus, X } from 'lucide-react';
import { formatLabel } from '@/lib/exercise-db';
import type { ExerciseDbItem } from '@/lib/types';
import { ExerciseAnimator } from './ExerciseAnimator';

interface ExerciseDetailModalProps {
  exercise: ExerciseDbItem | null;
  onClose: () => void;
  onOpenAlternatives: (exercise: ExerciseDbItem) => void;
  onAddToProfile: (exercise: ExerciseDbItem) => void;
}

export function ExerciseDetailModal({
  exercise,
  onClose,
  onOpenAlternatives,
  onAddToProfile,
}: ExerciseDetailModalProps) {
  if (!exercise) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-2 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-detail-title"
    >
      <div className="il-modal-surface flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-teal-300/25 bg-teal-400/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-200">
                {formatLabel(exercise.category)}
              </span>
              <span className="rounded-full border border-[#F39C6B]/30 bg-[#F39C6B]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F39C6B]">
                {formatLabel(exercise.level)}
              </span>
            </div>
            <h2
              id="exercise-detail-title"
              className="mt-1 text-lg font-extrabold leading-tight text-[#F8FAFC]"
            >
              {exercise.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise detail"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#94A3B8] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <ExerciseAnimator key={exercise.id} exercise={exercise} />

          {/* Instructions */}
          {exercise.instructions.length > 0 && (
            <section className="il-card-subtle p-4">
              <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F8FAFC]">
                <ListOrdered className="h-4 w-4 text-teal-300" />
                Step-by-Step Instructions
              </h3>
              <ol className="space-y-2">
                {exercise.instructions.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-[#94A3B8]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-teal-300/25 bg-teal-400/15 text-[10px] font-extrabold text-teal-200">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {/* Sticky Actions Footer */}
        <div className="flex gap-2.5 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={() => onOpenAlternatives(exercise)}
            className="il-btn-teal flex min-h-[48px] flex-1 items-center justify-center gap-1.5 px-3 text-xs font-bold"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>See Alternatives / Swap</span>
          </button>

          <button
            type="button"
            onClick={() => onAddToProfile(exercise)}
            className="il-btn-primary flex min-h-[48px] flex-1 items-center justify-center gap-1.5 px-3 text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add to Profile</span>
          </button>
        </div>
      </div>
    </div>
  );
}
