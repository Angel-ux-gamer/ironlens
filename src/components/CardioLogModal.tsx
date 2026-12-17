'use client';

import { useState } from 'react';
import { Flame, Loader2, X } from 'lucide-react';

interface CardioLogModalProps {
  isOpen: boolean;
  isAuthenticated: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onSaveCardio: (params: {
    title: string;
    durationMinutes: number;
    caloriesBurned: number;
    notes?: string;
  }) => Promise<void>;
}

const CARDIO_TYPES = [
  { label: 'Running', calPerMin: 11 },
  { label: 'Cycling', calPerMin: 9 },
  { label: 'Rowing', calPerMin: 10 },
  { label: 'HIIT', calPerMin: 12 },
  { label: 'Jump Rope', calPerMin: 12 },
  { label: 'Brisk Walk', calPerMin: 5 },
  { label: 'Swimming', calPerMin: 10 },
];

export function CardioLogModal({
  isOpen,
  isAuthenticated,
  onClose,
  onRequireAuth,
  onSaveCardio,
}: CardioLogModalProps) {
  const [activity, setActivity] = useState('Running');
  const [duration, setDuration] = useState(25);
  const [calories, setCalories] = useState(275);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSelectActivity = (label: string, calPerMin: number) => {
    setActivity(label);
    setCalories(Math.round(duration * calPerMin));
  };

  const handleDurationChange = (nextMin: number) => {
    const safeMin = Math.max(1, nextMin);
    setDuration(safeMin);
    const rate = CARDIO_TYPES.find((c) => c.label === activity)?.calPerMin ?? 9;
    setCalories(Math.round(safeMin * rate));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onClose();
      onRequireAuth();
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSaveCardio({
        title: `${activity} Session`,
        durationMinutes: duration,
        caloriesBurned: calories,
        notes,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log cardio session.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cardio-modal-title"
    >
      <div className="il-modal-surface w-full max-w-md p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F39C6B]/30 bg-[#F39C6B]/20 text-[#F39C6B]">
              <Flame className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <h2 id="cardio-modal-title" className="text-lg font-extrabold text-[#F8FAFC]">
                Log Cardio Session
              </h2>
              <p className="text-xs font-medium text-[#94A3B8]">
                Saves straight to your Supabase activity log
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cardio modal"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#94A3B8] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold text-[#94A3B8]">Activity Type</p>
            <div className="flex flex-wrap gap-2">
              {CARDIO_TYPES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSelectActivity(item.label, item.calPerMin)}
                  className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    activity === item.label
                      ? 'bg-[#F39C6B] text-[#0B0D10] shadow-sm'
                      : 'il-pill text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cardio-duration"
                className="mb-1.5 block text-xs font-bold text-[#94A3B8]"
              >
                Duration (min)
              </label>
              <input
                id="cardio-duration"
                type="number"
                min={1}
                max={300}
                value={duration}
                onChange={(e) => handleDurationChange(Number(e.target.value) || 1)}
                className="il-input min-h-[48px] w-full px-3.5 text-base font-extrabold tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="cardio-calories"
                className="mb-1.5 block text-xs font-bold text-[#94A3B8]"
              >
                Calories (kcal)
              </label>
              <input
                id="cardio-calories"
                type="number"
                min={0}
                max={4000}
                value={calories}
                onChange={(e) => setCalories(Math.max(0, Number(e.target.value) || 0))}
                className="il-input min-h-[48px] w-full px-3.5 text-base font-extrabold tabular-nums text-[#F39C6B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cardio-notes" className="mb-1.5 block text-xs font-bold text-[#94A3B8]">
              Notes (optional)
            </label>
            <input
              id="cardio-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Zone 2 outdoor run, 4.2 km"
              className="il-input min-h-[46px] w-full px-3.5 text-sm font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#F39C6B] px-5 text-sm font-extrabold text-[#0B0D10] shadow-md transition hover:brightness-105 active:scale-98 disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Flame className="h-5 w-5" />}
            <span>
              {isAuthenticated
                ? isSaving
                  ? 'Saving...'
                  : 'Save Cardio Log'
                : 'Sign In to Save Cardio'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
