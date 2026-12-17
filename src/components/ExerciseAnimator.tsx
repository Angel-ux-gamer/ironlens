'use client';

import { useEffect, useState } from 'react';
import { Dumbbell, Gauge, Pause, Play } from 'lucide-react';
import { buildExerciseImageUrl, formatLabel } from '@/lib/exercise-db';
import type { ExerciseDbItem } from '@/lib/types';

interface ExerciseAnimatorProps {
  exercise: ExerciseDbItem;
  compact?: boolean;
}

export function ExerciseAnimator({ exercise, compact = false }: ExerciseAnimatorProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<'1x' | '0.5x'>('1x');
  const [activeFrame, setActiveFrame] = useState<0 | 1>(0);
  const [useFallbackCdn, setUseFallbackCdn] = useState<Record<number, boolean>>({});

  const hasTwoFrames = exercise.images.length >= 2;
  const frame0Path = exercise.images[0];
  const frame1Path = exercise.images[1] ?? exercise.images[0];

  useEffect(() => {
    if (!isPlaying || !hasTwoFrames) return;
    const intervalMs = speed === '1x' ? 1100 : 2200;
    const timer = window.setInterval(() => {
      setActiveFrame((prev) => (prev === 0 ? 1 : 0));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hasTwoFrames, isPlaying, speed]);

  const frame0Url = frame0Path
    ? buildExerciseImageUrl(frame0Path, Boolean(useFallbackCdn[0]))
    : null;
  const frame1Url = frame1Path
    ? buildExerciseImageUrl(frame1Path, Boolean(useFallbackCdn[1]))
    : null;

  return (
    <div className="space-y-3">
      {/* Crisp White Animation Box in BOTH Glass UI and Solid UI */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm ${
          compact ? 'h-52' : 'h-64'
        }`}
      >
        {frame0Url ? (
          <>
            {/* Start Position: 0.jpg */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={frame0Url}
              alt={`${exercise.name} — start position`}
              onError={() => {
                if (!useFallbackCdn[0]) {
                  setUseFallbackCdn((prev) => ({ ...prev, 0: true }));
                }
              }}
              className={`absolute inset-0 h-full w-full object-contain p-3 transition-opacity duration-500 ease-in-out ${
                !hasTwoFrames || activeFrame === 0 ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* End Position: 1.jpg */}
            {hasTwoFrames && frame1Url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={frame1Url}
                alt={`${exercise.name} — end position`}
                onError={() => {
                  if (!useFallbackCdn[1]) {
                    setUseFallbackCdn((prev) => ({ ...prev, 1: true }));
                  }
                }}
                className={`absolute inset-0 h-full w-full object-contain p-3 transition-opacity duration-500 ease-in-out ${
                  activeFrame === 1 ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-[#52606D]">
            <Dumbbell className="h-10 w-10 text-[#2F9D8E]" />
            <p className="mt-2 text-xs font-bold">No preview image available</p>
          </div>
        )}

        {/* Phase Indicator Pill */}
        {hasTwoFrames && (
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#1F2933]/80 px-3 py-1 text-[11px] font-extrabold text-white">
            <span
              className={`h-2 w-2 rounded-full ${
                activeFrame === 0 ? 'bg-[#2F9D8E]' : 'bg-[#F39C6B]'
              }`}
            />
            <span>{activeFrame === 0 ? 'Start Position' : 'Peak Contraction'}</span>
          </div>
        )}
      </div>

      {/* Playback & Speed Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {hasTwoFrames && (
          <>
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#2F9D8E] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578] active:scale-95"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSpeed((prev) => (prev === '1x' ? '0.5x' : '1x'))}
              className="il-card-subtle inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs font-extrabold text-[#1F2933] transition active:scale-95"
            >
              <Gauge className="h-3.5 w-3.5 text-[#2F9D8E]" />
              <span>{speed === '1x' ? '1x Normal' : '0.5x Slow-Mo'}</span>
            </button>
          </>
        )}

        {/* Required Equipment Badge */}
        <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-extrabold text-[#1F2933]">
          <Dumbbell className="h-3.5 w-3.5 text-[#2F9D8E]" />
          <span>{formatLabel(exercise.equipment)}</span>
        </span>
      </div>

      {/* Primary & Secondary Muscles Badges */}
      <div className="flex flex-wrap items-center gap-1.5">
        {exercise.primaryMuscles.map((muscle) => (
          <span
            key={`primary-${muscle}`}
            className="rounded-full border border-[#EF4444]/25 bg-[#EF4444]/12 px-3 py-1 text-[11px] font-extrabold text-[#DC2626]"
          >
            Primary: {formatLabel(muscle)}
          </span>
        ))}
        {exercise.secondaryMuscles.map((muscle) => (
          <span
            key={`secondary-${muscle}`}
            className="rounded-full border border-[#2F9D8E]/20 bg-[#2F9D8E]/12 px-3 py-1 text-[11px] font-bold text-[#2F9D8E]"
          >
            {formatLabel(muscle)}
          </span>
        ))}
      </div>
    </div>
  );
}
