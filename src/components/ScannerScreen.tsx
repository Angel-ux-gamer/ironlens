'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Dumbbell,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { EquipmentScanExercise, EquipmentScanResult } from '@/lib/types';
import type { ExerciseDraft } from './AddToProfileModal';

interface ScannerScreenProps {
  onAddExerciseToProfile: (draft: ExerciseDraft) => void;
}

async function compressImageToBase64(file: File): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image file.'));
      image.src = objectUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize image canvas.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const base64 = dataUrl.split(',')[1] ?? '';
    return { base64, mimeType: 'image/jpeg', previewUrl: dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ScannerScreen({ onAddExerciseToProfile }: ScannerScreenProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [hint, setHint] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<EquipmentScanResult | null>(null);

  const runEquipmentScan = async (base64: string, type: string, optionalHint?: string) => {
    setIsScanning(true);
    setErrorMsg(null);
    setScanResult(null);

    try {
      const response = await fetch('/api/scan-equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: type,
          hint: optionalHint,
        }),
      });

      const payload = (await response.json()) as {
        result?: EquipmentScanResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.error || 'Could not scan this equipment photo.');
      }

      setScanResult(payload.result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Something went wrong while analyzing the image.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    try {
      const compressed = await compressImageToBase64(file);
      setPreviewUrl(compressed.previewUrl);
      setImageBase64(compressed.base64);
      setMimeType(compressed.mimeType);
      await runEquipmentScan(compressed.base64, compressed.mimeType, hint);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process this photo.');
    }
  };

  const handleAddScannedExercise = (ex: EquipmentScanExercise) => {
    if (!scanResult) return;
    onAddExerciseToProfile({
      exerciseName: ex.name,
      category: scanResult.category,
      equipment: scanResult.equipmentName,
      sets: ex.sets || 3,
      reps: ex.reps || '10-12',
      restNotes: ex.restNotes || '',
      source: 'scanner',
    });
  };

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#2F9D8E]">
          Gemini Vision AI
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2933]">
          AI Equipment Scanner
        </h1>
        <p className="mt-1 text-xs font-medium text-[#52606D]">
          Point your camera at any gym machine, bench, cable stack, or free weight for instant
          setup instructions and exercises.
        </p>
      </header>

      {/* Hidden inputs for Camera & File Upload */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Capture Card */}
      <section className="il-card p-5">
        {previewUrl ? (
          <div className="relative mb-4 h-64 w-full overflow-hidden rounded-2xl bg-black/5">
            <Image
              src={previewUrl}
              alt="Scanned gym equipment"
              fill
              unoptimized
              className="object-cover"
            />
            {isScanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white">
                <Loader2 className="h-9 w-9 animate-spin text-[#2F9D8E]" />
                <p className="mt-2 text-sm font-extrabold">Analyzing equipment…</p>
              </div>
            )}
          </div>
        ) : (
          <div className="il-card-subtle mb-4 flex flex-col items-center justify-center px-4 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2F9D8E]/15 text-[#2F9D8E]">
              <Sparkles className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <p className="mt-3 text-sm font-extrabold text-[#1F2933]">
              Ready to identify your machine
            </p>
            <p className="mt-1 max-w-xs text-xs font-medium text-[#52606D]">
              Works with cable towers, leg presses, smith machines, kettlebells, benches, and more.
            </p>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="scan-hint" className="mb-1 block text-xs font-bold text-[#1F2933]">
            Optional Context Note
          </label>
          <input
            id="scan-hint"
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="e.g., Focusing on upper chest today"
            className="il-input min-h-[44px] w-full px-3.5 text-sm font-medium text-[#1F2933]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => cameraInputRef.current?.click()}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#2F9D8E] px-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#258578] active:scale-98 disabled:opacity-60"
          >
            <Camera className="h-5 w-5" />
            <span>Open Camera</span>
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => uploadInputRef.current?.click()}
            className="il-card-subtle flex min-h-[52px] items-center justify-center gap-2 px-4 text-sm font-extrabold text-[#1F2933] transition hover:bg-white active:scale-98 disabled:opacity-60"
          >
            <ImagePlus className="h-5 w-5 text-[#2F9D8E]" />
            <span>Upload Photo</span>
          </button>
        </div>

        {imageBase64 && !isScanning && (
          <button
            type="button"
            onClick={() => runEquipmentScan(imageBase64, mimeType, hint)}
            className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-1.5 text-xs font-extrabold text-[#2F9D8E]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Re-analyze with current note</span>
          </button>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="il-card flex items-start gap-2.5 border-red-300 bg-red-50/90 p-4 text-xs font-bold text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Structured AI Result */}
      {scanResult && (
        <div className="space-y-4">
          {/* Equipment Identity */}
          <section className="il-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2F9D8E]/15 px-3 py-1 text-[11px] font-extrabold text-[#2F9D8E]">
                  <Dumbbell className="h-3.5 w-3.5" />
                  {scanResult.category}
                </span>
                <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#1F2933]">
                  {scanResult.equipmentName}
                </h2>
              </div>
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#2F9D8E]" />
            </div>

            {/* How to Adjust & Safety Tips */}
            <div className="mt-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F39C6B]">
                <ShieldAlert className="h-4 w-4" />
                How to Adjust &amp; Safety Tips
              </h3>
              <ul className="space-y-2">
                {scanResult.adjustmentAndSafetyTips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="il-card-subtle flex items-start gap-2.5 p-3 text-xs font-semibold leading-relaxed text-[#1F2933]"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F9D8E] text-[10px] font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Exercises You Can Do With It */}
          <section className="il-card p-5">
            <h3 className="mb-3 text-sm font-extrabold text-[#1F2933]">
              Exercises You Can Do With It
            </h3>
            <div className="space-y-2.5">
              {scanResult.exercises.map((exercise, idx) => (
                <div
                  key={`${exercise.name}-${idx}`}
                  className="il-card-subtle flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-[#1F2933]">{exercise.name}</p>
                    <p className="mt-0.5 text-xs font-bold text-[#2F9D8E]">
                      {exercise.targetMuscles} · {exercise.sets} × {exercise.reps}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#52606D]">
                      {exercise.restNotes}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddScannedExercise(exercise)}
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-1 rounded-full bg-[#2F9D8E] px-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#258578] active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                    <span>Add to Profile</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
