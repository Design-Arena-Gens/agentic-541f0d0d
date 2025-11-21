import { NextResponse } from "next/server";
import { generatorModels } from "@/lib/models";

const POLLINATIONS_MODELS: Record<string, string> = {
  "nano-banana": "banana",
  imagen: "imagen",
  "stable-diffusion-xl": "sdxl",
  "midjourney-v6": "midjourney"
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { modelId, prompt, negativePrompt, guidanceScale, steps, seed, aspectRatio } = body;

    const model = generatorModels.find((entry) => entry.id === modelId && entry.available);
    if (!model) {
      return NextResponse.json(
        { error: "Selected model is unavailable or does not exist." },
        { status: 400 }
      );
    }

    const ratio = parseAspectRatio(aspectRatio ?? model.aspectRatio);
    const width = ratio >= 1 ? 896 : Math.round(896 * ratio);
    const height = ratio >= 1 ? Math.round(896 / ratio) : 896;

    const payload = new URLSearchParams({
      prompt: buildPrompt(prompt, negativePrompt),
      model: POLLINATIONS_MODELS[model.id] ?? "sdxl",
      width: width.toString(),
      height: height.toString(),
      seed: seed?.toString() ?? "",
      guidance_scale: guidanceScale?.toString() ?? model.guidanceScale.toString(),
      steps: steps?.toString() ?? model.steps.toString()
    });

    const baseUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
    const imageUrl = `${baseUrl}?${payload.toString()}`;

    return NextResponse.json({ imageUrl });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error while preparing the generation request."
      },
      { status: 500 }
    );
  }
}

function parseAspectRatio(ratio: string): number {
  const [w, h] = ratio.split(":").map(Number);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return 1;
  }
  return w / h;
}

function buildPrompt(prompt: string, negativePrompt?: string): string {
  if (!negativePrompt) {
    return prompt;
  }
  return `${prompt} ::: negative prompt: ${negativePrompt}`;
}
