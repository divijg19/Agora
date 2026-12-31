import { motion } from "framer-motion";
import type { FighterDef } from "../../../../shared/fighter";
import type { MatchVerdict } from "../hooks/useEngineStream";
import { getFighterYOffset } from "../lib/spritePositioning";

interface FighterSpriteProps {
  fighter: FighterDef;
  isActive: boolean;
  facing: "left" | "right";
  pointing: boolean;
  verdict?: MatchVerdict | null;
  userVote?: string | null;
}

export function FighterSprite({
  fighter,
  isActive,
  facing,
  pointing,
  verdict,
  userVote,
}: FighterSpriteProps) {
  const isMirrored = facing === "left";
  const isDefeated = verdict && userVote && verdict.winner_id !== fighter.id;
  const spriteSrc = pointing
    ? fighter.animations.pointing
    : fighter.animations.idle;

  const spriteAnimation = isDefeated
    ? {
        y: 200,
        rotate: facing === "right" ? -90 : 90,
        opacity: 0,
        filter: "grayscale(1)",
      }
    : {
        scale: isActive ? 1 : 0.95,
        filter: isActive ? "brightness(1)" : "brightness(.7) grayscale(.35)",
      };
  const yOffset = getFighterYOffset(fighter.id);

  return (
    <motion.div
      animate={spriteAnimation}
      transition={{ duration: isDefeated ? 1.5 : 0.25 }}
      className="w-auto flex items-end justify-center relative overflow-visible drop-shadow-2xl"
      style={{
        height: "var(--sprite-height)",
        transformOrigin: "bottom center",
      }}
    >
      <img
        src={spriteSrc}
        alt={`${fighter.name} ${pointing ? "pointing" : "idle"}`}
        className="h-full w-auto max-w-none object-contain object-bottom pixelated"
        style={{
          transform: `translateY(${yOffset}) ${isMirrored ? "scaleX(-1)" : ""}`,
          imageRendering: "pixelated",
        }}
      />
    </motion.div>
  );
}
