import { NextResponse } from 'next/server';
import { Type, type Schema } from '@google/genai';
import {
  GeminiServiceError,
  generateWithFallback,
  sanitizeGeminiErrorMessage,
} from '@/lib/gemini';

const equipmentScanSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    equipmentName: {
      type: Type.STRING,
      description: 'Specific gym or fitness equipment name identified in the photo',
    },
    category: {
      type: Type.STRING,
      description:
        'Primary equipment category such as Strength Machine, Free Weights, Cable Machine, Cardio Machine, or Bodyweight / Rig',
    },
    adjustmentAndSafetyTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 5 concise, practical bullet tips for adjusting seat/pins/handles and lifting safely with proper form',
    },
    exercises: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: 'Exercise name performed on or with this equipment',
          },
          targetMuscles: {
            type: Type.STRING,
            description: 'Primary muscle group(s) worked, e.g., Chest & Triceps',
          },
          sets: {
            type: Type.INTEGER,
            description: 'Recommended number of sets (typically 3 or 4)',
          },
          reps: {
            type: Type.STRING,
            description: 'Recommended rep range or duration (e.g., 10-12 or 30s)',
          },
          restNotes: {
            type: Type.STRING,
            description: 'Short form cue and rest recommendation (e.g., 60s rest · control the descent)',
          },
        },
        required: ['name', 'targetMuscles', 'sets', 'reps', 'restNotes'],
      },
      description: '4 to 6 effective exercises the user can perform with this equipment',
    },
  },
  required: ['equipmentName', 'category', 'adjustmentAndSafetyTips', 'exercises'],
};

export async function POST(request: Request) {
  let body: {
    imageBase64?: string;
    mimeType?: string;
    hint?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const rawBase64 = body.imageBase64?.trim() ?? '';
  const imageBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
  const mimeType = body.mimeType || 'image/jpeg';
  const hint = body.hint?.trim();

  if (!imageBase64) {
    return NextResponse.json(
      { error: 'Please capture or upload a photo of gym equipment.' },
      { status: 400 }
    );
  }

  if (imageBase64.length > 6_500_000) {
    return NextResponse.json(
      { error: 'Image is too large. Please upload a smaller or compressed photo.' },
      { status: 413 }
    );
  }

  try {
    const { text, model } = await generateWithFallback({
      contents: [
        {
          text: `Identify the gym or fitness equipment in this photo${
            hint ? ` (user note: "${hint}")` : ''
          }. Provide the equipment name, category, step-by-step adjustment and safety tips, and 4 to 6 practical exercises a user can do with it (with sets, reps, target muscles, and rest/form notes). If the photo is unclear or not gym equipment, still provide your closest helpful fitness guidance and note the uncertainty in adjustmentAndSafetyTips.`,
        },
        {
          inlineData: {
            data: imageBase64,
            mimeType,
          },
        },
      ],
      config: {
        systemInstruction:
          'You are IronLens, an expert certified strength and conditioning coach and gym equipment specialist. Give crisp, practical, safety-first setup instructions and effective exercises tailored to the exact equipment visible in the photo.',
        responseMimeType: 'application/json',
        responseSchema: equipmentScanSchema,
        temperature: 0.2,
      },
    });

    const result = JSON.parse(text);
    return NextResponse.json({ result, model });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return NextResponse.json({ code: err.code, error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        code: 'AI_ERROR',
        error: sanitizeGeminiErrorMessage(
          err,
          'Could not analyze this equipment photo right now. Please try again.'
        ),
      },
      { status: 500 }
    );
  }
}
