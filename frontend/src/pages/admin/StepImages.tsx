import { useRef, useState } from "react";
import { imageUrl } from "../../api";
import { useFeaturesT } from "../../i18n-features";
import { admin, type GuideImage } from "./data";

/** Longest side of an uploaded picture: enough for a phone or a laptop screen. */
const MAX_SIDE = 1600;

/** Shrinks a photo in the browser and returns it as base64 JPEG (without the "data:" prefix). */
async function prepare(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    // Transparent PNGs get a white background instead of black
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Pictures for an existing guide's steps, one per step and shared by all languages.
 * Steps are counted from the saved Russian text, as the server does.
 */
export function StepImages({ guideId, steps, initial }: { guideId: number; steps: string[]; initial: GuideImage[] }) {
  const f = useFeaturesT().images;
  const [images, setImages] = useState(() => new Map(initial.map((i) => [i.step, i.id])));
  const [busyStep, setBusyStep] = useState<number | null>(null);
  const [error, setError] = useState<{ step: number; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef(0);

  function pick(step: number) {
    target.current = step;
    input.current?.click();
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    const step = target.current;
    setBusyStep(step);
    setError(null);
    try {
      const data = await prepare(file);
      const img = await admin.uploadImage(guideId, step, data);
      setImages((cur) => new Map(cur).set(step, img.id));
    } catch {
      setError({ step, text: f.tooLarge });
    }
    setBusyStep(null);
  }

  async function remove(step: number) {
    setBusyStep(step);
    try {
      await admin.deleteImage(guideId, step);
      setImages((cur) => {
        const next = new Map(cur);
        next.delete(step);
        return next;
      });
    } catch {
      // stays as it was
    }
    setBusyStep(null);
  }

  return (
    <section className="mt-14 max-w-2xl">
      <h2 className="font-medium">{f.title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{f.hint}</p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <ol className="mt-4 border-t border-line">
        {steps.map((text, step) => {
          const id = images.get(step);
          const busy = busyStep === step;
          return (
            <li key={step} className="flex gap-4 border-b border-line py-3.5">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-subtle text-xs text-muted">
                {id ? <img src={imageUrl(id)} alt="" className="size-full object-cover" /> : step + 1}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">{f.stepN(step + 1)}</p>
                <p className="line-clamp-2 text-sm leading-relaxed">{text}</p>
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-sm">
                  {busy ? (
                    <span className="text-muted">{f.uploading}</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => pick(step)}
                        className="underline underline-offset-4 hover:text-fg"
                      >
                        {id ? f.replace : f.upload}
                      </button>
                      {id && (
                        <button
                          type="button"
                          onClick={() => remove(step)}
                          className="text-muted underline-offset-4 hover:text-warn hover:underline"
                        >
                          {f.remove}
                        </button>
                      )}
                    </>
                  )}
                </div>
                {error?.step === step && <p className="mt-1 text-sm text-warn">{error.text}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
