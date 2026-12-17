'use client';

import { useState } from 'react';
import { Check, Loader2, Plus, X } from 'lucide-react';
import type { WorkoutProfile } from '@/lib/types';

export interface ExerciseDraft {
  exerciseName: string;
  category: string;
  equipment: string;
  sets: number;
  reps: string;
  restNotes: string;
  source: 'library' | 'scanner' | 'custom';
}

interface AddToProfileModalProps {
  draft: ExerciseDraft | null;
  profiles: WorkoutProfile[];
  isAuthenticated: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onCreateProfileAndAdd: (params: {
    profileName: string;
    focusArea: string;
    draft: ExerciseDraft;
  }) => Promise<void>;
  onAddToExistingProfile: (params: {
    profileId: string;
    draft: ExerciseDraft;
  }) => Promise<void>;
}

export function AddToProfileModal({
  draft,
  profiles,
  isAuthenticated,
  onClose,
  onRequireAuth,
  onCreateProfileAndAdd,
  onAddToExistingProfile,
}: AddToProfileModalProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id ?? '__new__');
  const [newProfileName, setNewProfileName] = useState('');
  const [newFocusArea, setNewFocusArea] = useState('Strength');
  const [sets, setSets] = useState(draft?.sets ?? 3);
  const [reps, setReps] = useState(draft?.reps ?? '10-12');
  const [restNotes, setRestNotes] = useState(draft?.restNotes ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!draft) return null;

  const effectiveChoice =
    profiles.length === 0 ? '__new__' : selectedProfileId || profiles[0]?.id || '__new__';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onClose();
      onRequireAuth();
      return;
    }

    setErrorMsg(null);
    const updatedDraft: ExerciseDraft = {
      ...draft,
      sets: Math.max(1, sets || 3),
      reps: reps.trim() || '10-12',
      restNotes: restNotes.trim(),
    };

    setIsSaving(true);
    try {
      if (effectiveChoice === '__new__') {
        const cleanName = newProfileName.trim();
        if (!cleanName) {
          setErrorMsg('Enter a name for your new workout profile.');
          setIsSaving(false);
          return;
        }
        await onCreateProfileAndAdd({
          profileName: cleanName,
          focusArea: newFocusArea,
          draft: updatedDraft,
        });
      } else {
        await onAddToExistingProfile({
          profileId: effectiveChoice,
          draft: updatedDraft,
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save exercise.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-profile-title"
    >
      <div className="il-modal-surface max-h-[90dvh] w-full max-w-md overflow-y-auto p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F9D8E]">
              Save Exercise to Profile
            </p>
            <h2 id="add-to-profile-title" className="text-lg font-extrabold text-[#1F2933]">
              {draft.exerciseName}
            </h2>
            <p className="text-xs font-medium text-[#52606D]">
              {draft.equipment} · {draft.category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/5 text-[#52606D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="space-y-4">
            <p className="rounded-2xl bg-[#2F9D8E]/10 p-3.5 text-sm font-semibold text-[#1F2933]">
              Sign in with your Supabase account to save exercises to your custom workout profiles
              and sync across devices.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
              className="flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#2F9D8E] text-sm font-extrabold text-white"
            >
              Sign In / Create Account
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                {errorMsg}
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-bold text-[#1F2933]">Choose Workout Profile</p>
              <div className="space-y-2">
                {profiles.map((profile) => {
                  const active = effectiveChoice === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setSelectedProfileId(profile.id)}
                      className={`flex min-h-[48px] w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                        active
                          ? 'border-[#2F9D8E] bg-[#2F9D8E]/12'
                          : 'border-slate-200/80 bg-white/60 hover:bg-white'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-extrabold text-[#1F2933]">{profile.name}</p>
                        <p className="text-[11px] font-semibold text-[#52606D]">
                          {profile.focusArea} · {profile.exercises.length} exercises
                        </p>
                      </div>
                      {active && <Check className="h-5 w-5 text-[#2F9D8E]" strokeWidth={2.6} />}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedProfileId('__new__')}
                  className={`flex min-h-[48px] w-full items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-extrabold transition ${
                    effectiveChoice === '__new__'
                      ? 'border-[#2F9D8E] bg-[#2F9D8E]/12 text-[#2F9D8E]'
                      : 'border-dashed border-slate-300 text-[#52606D]'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  Create New Workout Profile
                </button>
              </div>
            </div>

            {effectiveChoice === '__new__' && (
              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-black/5 p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                    Profile Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="e.g., Push Day"
                    className="il-input min-h-[44px] w-full px-3 text-sm font-semibold text-[#1F2933]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1F2933]">Focus Area</label>
                  <select
                    value={newFocusArea}
                    onChange={(e) => setNewFocusArea(e.target.value)}
                    className="il-input min-h-[44px] w-full px-3 text-sm font-semibold text-[#1F2933]"
                  >
                    <option value="Strength">Strength</option>
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Legs">Legs</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="HIIT">HIIT</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Full Body">Full Body</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1F2933]">Sets</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={sets}
                  onChange={(e) => setSets(Math.max(1, Number(e.target.value) || 1))}
                  className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold text-[#1F2933] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1F2933]">Reps / Duration</label>
                <input
                  type="text"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="10-12"
                  className="il-input min-h-[46px] w-full px-3 text-sm font-extrabold text-[#1F2933]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F2933]">
                Rest &amp; Form Notes
              </label>
              <input
                type="text"
                value={restNotes}
                onChange={(e) => setRestNotes(e.target.value)}
                placeholder="60s rest · steady tempo"
                className="il-input min-h-[46px] w-full px-3 text-sm font-medium text-[#1F2933]"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2F9D8E] px-5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#258578] disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
              <span>{isSaving ? 'Saving...' : 'Save to Profile'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
