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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-detail-title"
    >
      <div className="il-modal-surface flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 p-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#2F9D8E]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#2F9D8E]">
                {formatLabel(exercise.category)}
              </span>
              <span className="rounded-full bg-[#F39C6B]/18 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#C2410C]">
                {formatLabel(exercise.level)}
              </span>
            </div>
            <h2
              id="exercise-detail-title"
              className="mt-1 text-lg font-extrabold leading-tight text-[#1F2933]"
            >
              {exercise.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise detail"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/5 text-[#52606D]"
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
              <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1F2933]">
                <ListOrdered className="h-4 w-4 text-[#2F9D8E]" />
                Step-by-Step Instructions
              </h3>
              <ol className="space-y-2">
                {exercise.instructions.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-[#323F4B]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F9D8E]/15 text-[10px] font-extrabold text-[#2F9D8E]">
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
        <div className="flex gap-2.5 border-t border-slate-200/70 p-4">
          <button
            type="button"
            onClick={() => onOpenAlternatives(exercise)}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#2F9D8E]/35 bg-white px-3 text-xs font-extrabold text-[#2F9D8E] transition hover:bg-[#2F9D8E]/10"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>See Alternatives / Swap</span>
          </button>

          <button
            type="button"
            onClick={() => onAddToProfile(exercise)}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#2F9D8E] px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578]"
          >
            <Plus className="h-4 w-4" />
            <span>Add to Profile</span>
          </button>
        </div>
      </div>
    </div>
  );
}
