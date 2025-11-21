"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { clsx } from "clsx";

type Model = {
  id: string;
  name: string;
  provider: string;
  description: string;
  strengths: string[];
  defaultPrompt: string;
  aspectRatio: string;
  guidanceScale: number;
  steps: number;
  available: boolean;
};

type GenerationRequest = {
  modelId: string;
  prompt: string;
  negativePrompt?: string;
  guidanceScale?: number;
  steps?: number;
  aspectRatio?: string;
  seed?: number;
};

type GenerationResponse = {
  imageUrl: string;
};

export default function HomePage() {
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");
  const [negativePrompt, setNegativePrompt] = useState<string>("");
  const [guidanceScale, setGuidanceScale] = useState<number | undefined>();
  const [steps, setSteps] = useState<number | undefined>();
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");
  const [seed, setSeed] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ url: string; prompt: string; model: string }>>([]);

  useEffect(() => {
    fetch("/api/models")
      .then((res) => res.json())
      .then((data: Model[]) => {
        setModels(data);
        const firstAvailable = data.find((model) => model.available);
        if (firstAvailable) {
          setSelectedModel(firstAvailable.id);
          setPrompt(firstAvailable.defaultPrompt);
          setAspectRatio(firstAvailable.aspectRatio);
          setGuidanceScale(firstAvailable.guidanceScale);
          setSteps(firstAvailable.steps);
        }
      })
      .catch((err: unknown) => {
        console.error(err);
        setError("Unable to load models. Please refresh.");
      });
  }, []);

  const activeModel = useMemo(
    () => models.find((model) => model.id === selectedModel),
    [models, selectedModel]
  );

  const handleSelectModel = (modelId: string) => {
    const nextModel = models.find((model) => model.id === modelId);
    if (!nextModel || !nextModel.available) return;
    setSelectedModel(nextModel.id);
    setPrompt(nextModel.defaultPrompt);
    setAspectRatio(nextModel.aspectRatio);
    setGuidanceScale(nextModel.guidanceScale);
    setSteps(nextModel.steps);
  };

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeModel || !prompt.trim()) return;

    const payload: GenerationRequest = {
      modelId: activeModel.id,
      prompt,
      negativePrompt: negativePrompt.trim() || undefined,
      guidanceScale,
      steps,
      aspectRatio,
      seed: seed ? Number(seed) : undefined
    };

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const { error: message } = await response.json();
        throw new Error(message ?? "Failed to generate image");
      }

      const data = (await response.json()) as GenerationResponse;
      setHistory((prev) => [{ url: data.imageUrl, prompt, model: activeModel.name }, ...prev]);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRandomizeSeed = () => {
    const randomSeed = Math.floor(Math.random() * 999999999);
    setSeed(randomSeed.toString());
  };

  return (
    <main className="flex min-h-screen w-full items-start justify-center p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 rounded-3xl bg-black/40 p-8 shadow-[0_25px_60px_-45px_rgba(135,206,235,0.65)] backdrop-blur-xl md:p-12">
        <header className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
              DreamCanvas Studio
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 md:text-base">
              Craft bespoke visuals using flagship diffusion models. Fine-tune prompts, adjust artistic
              controls, and iterate rapidly with live previews leveraging Nano Banana, Imagen, Stable
              Diffusion XL, and more.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs uppercase tracking-widest text-slate-400">
            <span className="rounded-full bg-white/5 px-3 py-1">Text-to-Image</span>
            <span className="rounded-full bg-white/5 px-3 py-1">Realtime Generation</span>
            <span className="rounded-full bg-white/5 px-3 py-1">Prompt Engineering</span>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col gap-4">
            <form
              className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-white/5 p-6"
              onSubmit={handleGenerate}
            >
              <fieldset className="flex flex-col gap-4">
                <legend className="text-sm font-medium uppercase tracking-wide text-slate-400">
                  Model
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {models.map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => handleSelectModel(model.id)}
                      disabled={!model.available}
                      className={clsx(
                        "flex flex-col gap-2 rounded-xl border p-4 text-left transition",
                        model.id === selectedModel
                          ? "border-sky-400/80 bg-sky-500/10 shadow-[0_0_0_1px_rgba(56,189,248,0.25)]"
                          : "border-white/10 bg-black/30 hover:border-slate-400/50 hover:bg-white/10",
                        !model.available && "cursor-not-allowed opacity-50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-lg font-semibold text-slate-100">{model.name}</h2>
                          <p className="text-xs text-slate-400">{model.provider}</p>
                        </div>
                        <span className="rounded-full bg-white/10 px-2 py-1 text-[0.65rem] uppercase tracking-wide text-slate-300">
                          {model.available ? "Live" : "Soon"}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{model.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {model.strengths.map((pill) => (
                          <span
                            key={pill}
                            className="rounded-full bg-sky-400/10 px-2 py-1 text-[0.65rem] text-sky-200"
                          >
                            {pill}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Prompt
                  <textarea
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    rows={4}
                    placeholder="Describe what you want to create..."
                    className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                    required
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Negative Prompt
                  <textarea
                    value={negativePrompt}
                    onChange={(event) => setNegativePrompt(event.target.value)}
                    rows={4}
                    placeholder="What should the model avoid?"
                    className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                  />
                </label>
              </div>

              <div className="grid gap-5 md:grid-cols-4">
                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Guidance
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    max={20}
                    value={guidanceScale ?? ""}
                    onChange={(event) => setGuidanceScale(Number(event.target.value))}
                    className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                  />
                  <span className="text-xs text-slate-400">
                    Higher values follow the prompt more closely.
                  </span>
                </label>

                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Steps
                  <input
                    type="number"
                    min={10}
                    max={80}
                    value={steps ?? ""}
                    onChange={(event) => setSteps(Number(event.target.value))}
                    className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                  />
                  <span className="text-xs text-slate-400">More steps yield sharper details.</span>
                </label>

                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Aspect Ratio
                  <select
                    value={aspectRatio}
                    onChange={(event) => setAspectRatio(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                  >
                    <option value="1:1">1:1 Square</option>
                    <option value="3:4">3:4 Portrait</option>
                    <option value="4:5">4:5 Portrait</option>
                    <option value="16:9">16:9 Landscape</option>
                    <option value="21:9">21:9 Ultrawide</option>
                  </select>
                </label>

                <label className="flex flex-col gap-2 text-sm text-slate-200">
                  Seed
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={seed}
                      onChange={(event) => setSeed(event.target.value)}
                      placeholder="Random"
                      className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/40"
                    />
                    <button
                      type="button"
                      onClick={handleRandomizeSeed}
                      className="rounded-lg border border-sky-400/50 px-3 py-2 text-xs font-medium text-sky-300 transition hover:bg-sky-500/10"
                    >
                      Random
                    </button>
                  </div>
                  <span className="text-xs text-slate-400">Use the same seed to reproduce results.</span>
                </label>
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/5 px-3 py-2 text-sm text-red-200">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 via-sky-400 to-violet-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(56,189,248,0.65)] transition hover:shadow-[0_10px_30px_-10px_rgba(129,140,248,0.85)] disabled:pointer-events-none disabled:opacity-50"
                  disabled={isGenerating}
                >
                  {isGenerating ? "Rendering..." : "Generate Image"}
                </button>
                <span className="text-xs text-slate-400">
                  Generation links leverage Pollinations API for instant previews.
                </span>
              </div>
            </form>

            <section className="rounded-2xl border border-white/10 bg-black/30 p-6">
              <header className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-200">Generation History</h3>
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  {history.length} renders
                </span>
              </header>
              {history.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400">
                  No images yet. Create your first render to see it appear here.
                </p>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {history.map(({ url, prompt: promptText, model }, index) => (
                    <figure
                      key={`${url}-${index}`}
                      className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/5"
                    >
                      <Image
                        src={`${url}&now=${Date.now()}`}
                        alt={promptText}
                        width={512}
                        height={512}
                        className="h-56 w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <figcaption className="flex flex-col gap-1 p-4 text-xs text-slate-200">
                        <span className="font-semibold text-slate-100">{model}</span>
                        <span className="line-clamp-3 text-slate-300">{promptText}</span>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center text-[0.7rem] text-sky-300 hover:text-sky-200"
                        >
                          Open image →
                        </a>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h2 className="text-lg font-semibold text-slate-100">Model Insights</h2>
              <p className="mt-2 text-sm text-slate-300">
                {activeModel
                  ? `${activeModel.name} by ${activeModel.provider} is tuned for ${activeModel.strengths
                      .slice(0, 2)
                      .join(" and ")}.`
                  : "Select a model to explore its specialties and best practices."}
              </p>
              {activeModel && (
                <ul className="mt-4 flex flex-col gap-2 text-sm text-slate-300">
                  <li>
                    <span className="text-slate-400">Suggested prompt:</span>{" "}
                    <em>“{activeModel.defaultPrompt}”</em>
                  </li>
                  <li>
                    <span className="text-slate-400">Default aspect:</span> {activeModel.aspectRatio}
                  </li>
                  <li>
                    <span className="text-slate-400">Guidance:</span>{" "}
                    {activeModel.guidanceScale.toFixed(1)}
                  </li>
                  <li>
                    <span className="text-slate-400">Steps:</span> {activeModel.steps}
                  </li>
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h2 className="text-lg font-semibold text-slate-100">Prompt Recipes</h2>
              <div className="mt-4 flex flex-col gap-3 text-xs text-slate-200">
                <PromptChip
                  label="Cinematic Still"
                  prompt="cinematic still of a stormtrooper surfing bioluminescent waves at twilight, volumetric lighting, 8k"
                  onApply={setPrompt}
                />
                <PromptChip
                  label="Product Render"
                  prompt="luxury smartwatch product render hovering above marble pedestal, soft rim lighting, octane render"
                  onApply={setPrompt}
                />
                <PromptChip
                  label="Concept Art"
                  prompt="concept art of an underwater library filled with glowing books, painterly brush strokes, greg rutkowski"
                  onApply={setPrompt}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h2 className="text-lg font-semibold text-slate-100">Workflow Tips</h2>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-4 text-sm text-slate-300">
                <li>Pair vivid scene descriptors with material adjectives for richer outputs.</li>
                <li>Use seeds to iterate on lighting and color while retaining composition.</li>
                <li>Blend narrative cues (“sunrise”, “dusk”) with camera details (“tilt-shift”).</li>
              </ul>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}

type PromptChipProps = {
  label: string;
  prompt: string;
  onApply: (value: string) => void;
};

function PromptChip({ label, prompt, onApply }: PromptChipProps) {
  return (
    <button
      type="button"
      onClick={() => onApply(prompt)}
      className="flex flex-col gap-1 rounded-xl border border-slate-500/30 bg-black/40 p-3 text-left transition hover:border-sky-400/60 hover:bg-sky-500/10"
    >
      <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</span>
      <span className="text-sm text-slate-200">{prompt}</span>
    </button>
  );
}
