import { memo, useLayoutEffect, useRef } from "react";
import { preload } from "../lib/api";
import "./scenery.css";

// All measurements refer to the original 2560 × 1080 composition. Keep
// enough hidden paint behind the next layer for the camera to pan.
const layers = [
  { name: "sky", file: "Sky", top: 0, bottom: 420 },
  { name: "crowd", file: "Backdrop", top: 0, bottom: 840 },
  { name: "floor", file: "Arena", top: 660, bottom: 1080 },
] as const;
const width = 2560;
const bleed = 96;

export function loadScenery() {
  return preload(layers.map(({ file }) => `/arena/${file}.png`));
}

function paint(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  layer: (typeof layers)[number],
) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  const height = layer.bottom - layer.top;
  ctx.drawImage(image, 0, layer.top, width, height, bleed, 0, width, height);
  const pixels = ctx.getImageData(bleed, 0, width, height);
  const data = pixels.data;
  const matte = (i: number) =>
    (data[i] ?? 0) > 225 &&
    (data[i + 1] ?? 0) > 225 &&
    (data[i + 2] ?? 0) > 225;
  const stride = width * 4;
  for (let x = 0; x < width; x++) {
    const start = x * 4;
    const end = start + (height - 1) * stride;
    // The skyline has little windows between columns. Clear the matte
    // there as well, leaving the rest of the architecture untouched.
    if (layer.name !== "sky") {
      const limit = layer.name === "crowd" ? 320 : 120;
      for (let i = start; i < start + limit * stride; i += stride)
        if (matte(i)) data[i + 3] = 0;
    }
    if (layer.name !== "floor") {
      // Fill internal cutouts behind flags and torches as well as the
      // trailing edge. A pan can uncover either side of a narrow spire.
      let sample = start + (layer.name === "sky" ? 0 : 600) * stride;
      for (let i = sample + stride; i <= end; i += stride) {
        if (!matte(i)) {
          sample = i;
          continue;
        }
        if (sample === i - stride && sample >= start + 2 * stride)
          sample -= 2 * stride;
        data.copyWithin(i, sample, sample + 3);
      }
    }
  }
  ctx.putImageData(pixels, bleed, 0);
  // Mirror the outer strips so a pan on an ultrawide never reveals a void.
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(canvas, bleed, 0, bleed, height, -bleed, 0, bleed, height);
  ctx.drawImage(
    canvas,
    width,
    0,
    bleed,
    height,
    -canvas.width,
    0,
    bleed,
    height,
  );
  ctx.restore();
  return true;
}

// Setup and combat are mutually exclusive. Move their painted layers with
// the matchup so retries never read back or process the same pixels twice.
const prepared = new WeakMap<HTMLImageElement[], HTMLCanvasElement[]>();

function prepare(images: HTMLImageElement[]) {
  const existing = prepared.get(images);
  if (existing) return existing;
  const canvases: HTMLCanvasElement[] = [];
  for (const [i, layer] of layers.entries()) {
    const image = images[i];
    if (!image) return;
    const canvas = document.createElement("canvas");
    canvas.dataset.layer = layer.name;
    canvas.width = width + 2 * bleed;
    canvas.height = layer.bottom - layer.top;
    canvas.style.top = `${(layer.top / 1080) * 100}%`;
    canvas.style.left = `${(-100 * bleed) / width}%`;
    canvas.style.width = `${(100 * canvas.width) / width}%`;
    canvas.style.height = `${(100 * canvas.height) / 1080}%`;
    if (!paint(canvas, image, layer)) return;
    canvases.push(canvas);
  }
  prepared.set(images, canvases);
  return canvases;
}

export const ArenaScenery = memo(function ArenaScenery({
  images,
}: {
  images: HTMLImageElement[];
}) {
  const board = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = board.current;
    if (!root || !images.length) return;
    const canvases = prepare(images);
    if (!canvases) return;
    root.replaceChildren(...canvases);
    root.dataset.ready = "true";
    return () => {
      root.replaceChildren();
      delete root.dataset.ready;
    };
  }, [images]);
  return (
    <div className="arena-scenery" aria-hidden="true">
      <div className="arena-board" ref={board} />
    </div>
  );
});
