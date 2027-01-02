import * as m from "framer-motion/m";
import { memo, useLayoutEffect, useRef } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import type { MatchVerdict } from "../hooks/useEngineStream";
import type { StageLayout } from "../hooks/useStartMatch";
import { SpriteImage } from "./SpriteImage";

interface FighterSpriteProps {
  fighter: FighterDef;
  isActive: boolean;
  facing: "left" | "right";
  pointing: boolean;
  origin?: StageLayout["origins"][number];
  paused: boolean;
  verdict?: MatchVerdict | null;
  userVote?: string | null;
}

export const FighterSprite = memo(function FighterSprite({
  fighter,
  isActive,
  facing,
  pointing,
  origin,
  paused,
  verdict,
  userVote,
}: FighterSpriteProps) {
  const isMirrored = facing === "left";
  const isDefeated = verdict && userVote && verdict.winner_id !== fighter.id;
  const anchor = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = anchor.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!origin || !node || motion.matches || !origin.height) return;
    const target = node.getBoundingClientRect();
    const dx = origin.x * innerWidth - target.left;
    const dy = origin.y * innerHeight - target.top;
    const scale = (origin.height * innerHeight) / target.height;
    const entrance = node.animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
        { transform: "none" },
      ],
      { duration: 600, easing: "cubic-bezier(.22,.7,.24,1)" },
    );
    const stop = () => entrance.cancel();
    window.addEventListener("resize", stop, { once: true });
    motion.addEventListener("change", stop, { once: true });
    return () => {
      stop();
      window.removeEventListener("resize", stop);
      motion.removeEventListener("change", stop);
    };
  }, [origin]);
  const spriteAnimation = isDefeated
    ? {
        y: 200,
        rotate: facing === "right" ? -90 : 90,
        opacity: 0,
        filter: "grayscale(1)",
      }
    : {
        scale: isActive ? 1 : 0.95,
        filter: isActive ? "brightness(1)" : "brightness(.5) grayscale(.5)",
      };

  return (
    <div ref={anchor} className="fighter-anchor">
      <div className="fighter-action">
        <m.div
          animate={spriteAnimation}
          transition={{ duration: isDefeated ? 1.5 : 0.25 }}
          className="fighter-pose drop-shadow-2xl"
          style={{ scaleX: isMirrored ? -1 : 1 }}
        >
          <SpriteImage
            fighter={fighter}
            pointing={pointing}
            frozen={paused}
            label={`${fighter.name} ${pointing ? "pointing" : "idle"}`}
          />
        </m.div>
      </div>
    </div>
  );
});
