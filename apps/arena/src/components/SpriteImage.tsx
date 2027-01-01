import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import { decodedSprite } from "../lib/api";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeMotion(update: () => void) {
  reduced.addEventListener("change", update);
  return () => reduced.removeEventListener("change", update);
}

// CSS cannot pause an animated GIF. Use its first frame for a still pose.
export function SpriteImage({
  fighter,
  pointing = false,
  label,
  frozen = false,
}: {
  fighter: FighterDef;
  pointing?: boolean;
  label?: string;
  frozen?: boolean;
}) {
  const still =
    useSyncExternalStore(subscribeMotion, () => reduced.matches) || frozen;
  const ref = useRef<HTMLCanvasElement>(null);
  const src = pointing ? fighter.animations.pointing : fighter.animations.idle;
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!still || !canvas) return;
    const ready = decodedSprite(src);
    const image = ready ?? new Image();
    const draw = () => {
      canvas.width = image.naturalWidth / 2;
      canvas.height = image.naturalHeight / 2;
      canvas
        .getContext("2d")
        ?.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    if (ready) {
      draw();
      return;
    }
    image.onload = draw;
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [still, src]);
  const props = {
    className: pointing ? "pointing-sprite" : "idle-sprite",
    "data-fighter": fighter.id,
  };
  return still ? (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
      {...props}
    />
  ) : (
    <img alt={label ?? ""} draggable={false} src={src} {...props} />
  );
}
