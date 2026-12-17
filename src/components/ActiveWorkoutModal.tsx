'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Flame, Loader2, Play, RotateCcw, X } from 'lucide-react';

export interface ActiveWorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restNotes?: string | null;
  equipment?: string;
}

export interface ActiveWorkoutSession {
  title: string;
  profileId?: string | null;
  logType: 'workout' | 'cardio';
  estimatedCalories: number;
  exercises: ActiveWorkoutExercise[];
}

interface ActiveWorkoutModalProps {
  session: ActiveWorkoutSession | null;
  isAuthenticated: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onCompleteWorkout: (params: {
    title: string;
    profileId?: string | null;
    logType: 'workout' | 'cardio';
    durationMinutes: number;
    caloriesBurned: number;
    notes?: string;
  }) => Promise<void>;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ActiveWorkoutModal({
  session,
  isAuthenticated,
  onClose,
  onRequireAuth,
  onCompleteWorkout,
}: ActiveWorkoutModalProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restSec, setRestSec] = useState(0);
  const [completedSets, setCompletedSets] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setRestSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  if (!session) return null;

  const totalSetsCount = session.exercises.reduce((sum, ex) => sum + Math.max(1, ex.sets), 0);
  const doneSetsCount = Object.values(completedSets).filter(Boolean).length;
  const elapsedMinutes = Math.max(1, Math.round(elapsedSec / 60));

  const toggleSet = (exerciseId: string, setIndex: number) => {
    const key = `${exerciseId}:${setIndex}`;
    setCompletedSets((prev) => {
      const nextVal = !prev[key];
      if (nextVal) {
        setRestSec(60);
      }
      return { ...prev, [key]: nextVal };
    });
  };

  const handleFinish = async () => {
    if (!isAuthenticated) {
      onClose();
      onRequireAuth();
      return;
    }

    setIsSaving(true);
    try {
      const ratio = totalSetsCount > 0 ? Math.max(0.35, doneSetsCount / totalSetsCount) : 1;
      const calories = Math.round(session.estimatedCalories * ratio);
      await onCompleteWorkout({
        title: session.title,
        profileId: session.profileId ?? null,
        logType: session.logType,
        durationMinutes: Math.max(elapsedMinutes, 5),
        caloriesBurned: calories,
        notes: `${doneSetsCount}/${totalSetsCount} sets completed`,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F4F6F8] text-[#1F2933]"
      role="dialog"
      aria-modal="true"
      aria-label="Active workout session"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F9D8E]">
            Live Workout
          </p>
          <h2 className="text-lg font-extrabold leading-tight">{session.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit workout"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-[#52606D]"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Live Timers Banner */}
      <div className="grid grid-cols-3 gap-2.5 border-b border-slate-200 bg-white px-4 py-3">
        <div className="rounded-2xl bg-[#2F9D8E]/10 px-3 py-2 text-center">
          <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#2F9D8E]">
            <Clock className="h-3.5 w-3.5" />
            Elapsed
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#1F2933]">
            {formatClock(elapsedSec)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#F39C6B]/15 px-3 py-2 text-center">
          <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#F39C6B]">
            <Flame className="h-3.5 w-3.5" />
            Est. Burn
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#1F2933]">
            {session.estimatedCalories} kcal
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRestSec(restSec > 0 ? 0 : 60)}
          className="rounded-2xl bg-slate-100 px-3 py-2 text-center transition hover:bg-slate-200"
        >
          <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#52606D]">
            {restSec > 0 ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            Rest Timer
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#2F9D8E]">
            {restSec > 0 ? formatClock(restSec) : '60s'}
          </p>
        </button>
      </div>

      {/* Exercise Checklist */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {session.exercises.map((exercise, index) => (
          <div
            key={exercise.id}
            className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold text-[#2F9D8E]">
                  EXERCISE {index + 1}
                </span>
                <h3 className="text-base font-extrabold text-[#1F2933]">{exercise.name}</h3>
                {exercise.equipment && (
                  <p className="text-xs font-semibold text-[#52606D]">{exercise.equipment}</p>
                )}
              </div>
              <span className="rounded-full bg-[#2F9D8E]/12 px-3 py-1 text-xs font-extrabold text-[#2F9D8E]">
                {exercise.sets} × {exercise.reps}
              </span>
            </div>

            {exercise.restNotes && (
              <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-[#52606D]">
                {exercise.restNotes}
              </p>
            )}

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: Math.max(1, exercise.sets) }).map((_, setIdx) => {
                const key = `${exercise.id}:${setIdx}`;
                const checked = Boolean(completedSets[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSet(exercise.id, setIdx)}
                    className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border text-xs font-extrabold transition ${
                      checked
                        ? 'border-[#2F9D8E] bg-[#2F9D8E] text-white'
                        : 'border-slate-200 bg-slate-50 text-[#1F2933]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>S{setIdx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Finish Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-3.5">
        <button
          type="button"
          disabled={isSaving}
          onClick={handleFinish}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2F9D8E] px-6 text-base font-extrabold text-white shadow-md transition hover:bg-[#258578] disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
          <span>
            {isAuthenticated
              ? isSaving
                ? 'Saving Workout...'
                : `Finish & Save (${doneSetsCount}/${totalSetsCount} sets)`
              : 'Sign In to Save Workout'}
          </span>
        </button>
      </footer>
    </div>
  );
}
