import { motion } from "framer-motion";
import { memo, useMemo, useState } from "react";
import type { FighterDef } from "../../../../../shared/fighter";
import { usePlaybackDelay } from "../../hooks/usePlaybackDelay";
import { Callout } from "./Callout";
import {
  colorsForCharge,
  ORB_FLAME_TONGUES,
  ORB_INNER_FLAMES,
  STAGE_PROGRESSION,
} from "./constants";

function ChargeOrb({ charge, paused }: { charge: number; paused: boolean }) {
  const [settledCharge, setSettledCharge] = useState(0);
  const pulse = settledCharge !== charge;
  usePlaybackDelay(pulse ? charge : 0, paused, 350, () =>
    setSettledCharge(charge),
  );
  const colors = useMemo(() => colorsForCharge(charge), [charge]);
  const ratio = charge / 100;
  const stage =
    STAGE_PROGRESSION[Math.floor(Math.min(100, charge) / 10)] ??
    STAGE_PROGRESSION[0];
  const speed = (5.2 - ratio * 1.6) * stage.speedMult;
  return (
    <motion.div
      className="relative shrink-0 h-7 w-7 overflow-visible"
      animate={{ scale: pulse ? 1.12 : 1 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 30,
        duration: 0.35,
      }}
      aria-hidden
    >
      {charge > 0 && (
        <motion.div
          className="absolute left-1/2 top-1/2 h-[168%] w-[168%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          style={{
            background: colors.backFlameGradient,
            filter: "blur(3.5px)",
            mixBlendMode: "screen",
            transformOrigin: "50% 100%",
          }}
          animate={{
            opacity: [
              (0.14 + ratio * 0.44) * stage.opacityMult,
              (0.18 + ratio * 0.56) * stage.opacityMult,
              (0.16 + ratio * 0.5) * stage.opacityMult,
            ],
            scaleX: [
              (0.92 + ratio * 0.12) * stage.scaleMult,
              (0.96 + ratio * 0.16) * stage.scaleMult,
              (0.93 + ratio * 0.14) * stage.scaleMult,
            ],
            scaleY: [
              (0.9 + ratio * 0.22) * stage.scaleMult,
              (0.98 + ratio * 0.34) * stage.scaleMult,
              (0.92 + ratio * 0.28) * stage.scaleMult,
            ],
            y: [0, -2, -1],
          }}
          transition={{
            duration: speed,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}

      {charge > 12 && (
        <motion.div
          className="absolute inset-[12%] rounded-full overflow-hidden pointer-events-none"
          animate={{
            opacity: [
              (0.08 + ratio * 0.34) * stage.opacityMult,
              (0.12 + ratio * 0.42) * stage.opacityMult,
              (0.1 + ratio * 0.38) * stage.opacityMult,
            ],
            scale: [
              (0.99 + ratio * 0.02) * stage.scaleMult,
              (1.0 + ratio * 0.04) * stage.scaleMult,
              (0.995 + ratio * 0.03) * stage.scaleMult,
            ],
            y: [4, 0, -2],
          }}
          transition={{
            duration: speed,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            backgroundImage: colors.bottomCoronaGradient,
            backgroundPosition: "center bottom",
            filter: "blur(1.8px)",
            transformOrigin: "50% 50%",
          }}
        />
      )}

      {charge > 12 && (
        <div className="absolute inset-[10%] rounded-full overflow-hidden pointer-events-none">
          {ORB_FLAME_TONGUES.map((tongue) => (
            <motion.div
              key={tongue.id}
              className={`absolute rounded-full ${tongue.className}`}
              style={{
                background: colors.rimGlowGradient,
                filter: "blur(0.6px)",
                transformOrigin: "50% 100%",
              }}
              animate={{
                opacity: [
                  (0.12 + ratio * 0.42) * stage.opacityMult,
                  (0.18 + ratio * 0.7) * stage.opacityMult,
                  (0.14 + ratio * 0.55) * stage.opacityMult,
                ],
                scale: [
                  (0.7 + ratio * (charge >= 70 ? 0.36 : 0.24)) *
                    stage.scaleMult,
                  (0.76 + ratio * (charge >= 70 ? 0.48 : 0.3)) *
                    stage.scaleMult,
                  (0.72 + ratio * (charge >= 70 ? 0.4 : 0.26)) *
                    stage.scaleMult,
                ],
                y: [3, -1, 1],
                rotate: [-4, 4, -2],
              }}
              transition={{
                duration: speed,
                repeat: Infinity,
                ease: "easeInOut",
                delay: parseFloat(tongue.delay),
              }}
            />
          ))}
        </div>
      )}

      <motion.div
        className="absolute inset-0 rounded-full border border-[#2f6bff]/20 shadow-inner overflow-hidden"
        animate={{ scale: pulse ? 1 : 1 }}
        aria-hidden
      >
        <div className="absolute inset-0 rounded-full bg-[#081224]" />

        <motion.div
          className="absolute inset-[8%] rounded-full pointer-events-none"
          style={{
            background: colors.coreGradient,
            filter: "blur(1.5px)",
            mixBlendMode: "screen",
          }}
          animate={{
            scale: (0.78 + ratio * 0.2) * stage.scaleMult,
            opacity: (0.15 + Math.min(0.85, ratio)) * stage.opacityMult,
          }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />

        {/* Core layer 2 activates at stage 3 (30% charge) */}
        {charge >= 30 && (
          <motion.div
            className="absolute inset-[14%] rounded-full pointer-events-none"
            style={{
              background: colors.coreGradient,
              filter: "blur(2px)",
              mixBlendMode: "screen",
            }}
            animate={{
              opacity:
                Math.max(0, Math.min(0.9, ratio * 1.1)) * stage.opacityMult,
              scale: (0.9 + ratio * 0.15) * stage.scaleMult,
            }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        )}

        {/* Core layer 3 & high glow activate at stage 6 (60% charge) */}
        {charge >= 60 && (
          <motion.div
            className="absolute inset-[16%] rounded-full pointer-events-none"
            style={{
              background: colors.highGlow,
              filter: "blur(1.2px)",
              mixBlendMode: "screen",
            }}
            animate={{
              opacity:
                charge > 45
                  ? (0.2 + Math.min(0.66, ratio)) * stage.opacityMult
                  : 0,
              scale: (0.9 + ratio * 0.12) * stage.scaleMult,
            }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        )}

        {/* Inner flame wisps emerge at 10% charge, intensity grows with stage */}
        {charge > 10 && (
          <div className="absolute inset-0 pointer-events-none">
            {ORB_INNER_FLAMES.map((flame) => (
              <motion.div
                key={flame.id}
                className={`absolute rounded-full ${flame.className}`}
                style={{
                  background: colors.flameGradient,
                  filter: "blur(0.9px)",
                  transformOrigin: "50% 100%",
                }}
                animate={{
                  opacity: [
                    (0.18 + ratio * 0.46) * stage.opacityMult,
                    (0.28 + ratio * 0.62) * stage.opacityMult,
                    (0.2 + ratio * 0.52) * stage.opacityMult,
                  ],
                  scale: [
                    (0.6 + ratio * (charge >= 70 ? 0.42 : 0.28)) *
                      stage.scaleMult,
                    (0.66 + ratio * (charge >= 70 ? 0.52 : 0.34)) *
                      stage.scaleMult,
                    (0.62 + ratio * (charge >= 70 ? 0.46 : 0.3)) *
                      stage.scaleMult,
                  ],
                  y: [4, -1, 2],
                  rotate: [-2, 2, 0],
                }}
                transition={{
                  duration: speed,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: parseFloat(flame.delay),
                }}
              />
            ))}
          </div>
        )}

        <motion.div
          className="absolute left-0 right-0 bottom-0 rounded-b-full"
          animate={{ height: `${charge}%` }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
          style={{
            background: colors.fillGradient,
          }}
        />
      </motion.div>
    </motion.div>
  );
}
export const FighterHUD = memo(function FighterHUD({
  fighter,
  right,
  active,
  attack,
  paused,
  charge,
  defeated,
  show,
}: {
  fighter: FighterDef;
  right: boolean;
  active: boolean;
  attack: boolean;
  paused: boolean;
  charge: number;
  defeated: boolean;
  show: boolean;
}) {
  const hp = defeated ? 0 : 100;
  return (
    <div
      className={`fighter-hud absolute top-2 z-60 max-w-72 pointer-events-none ${right ? "right-2" : "left-2"}`}
    >
      <div className="w-full h-8 bg-black border-4 border-arena-border p-1 relative shadow-lg overflow-hidden rounded-md">
        {/* Slow catch-up (damage indicator) */}
        <motion.div
          initial={{ width: "100%" }}
          animate={{ width: `${hp}%` }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
          className="absolute inset-x-0 top-0 bottom-0 bg-yellow-400"
        />

        {/* Fast foreground (actual HP) */}
        <motion.div
          initial={{ width: "100%" }}
          animate={{ width: `${hp}%` }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className={`absolute inset-x-0 top-0 bottom-0 ${fighter.color} shadow-[inset_0_-4px_rgba(0,0,0,0.3)]`}
        />

        {/* Glass glare overlay */}
        <div className="absolute top-0 inset-x-0 right-0 h-1/3 bg-white/20 z-10 pointer-events-none" />
      </div>
      <div dir={right ? "rtl" : "ltr"} className="flex gap-1 items-center pt-1">
        <div className="relative shrink-0 flex flex-col items-center" dir="ltr">
          <meter
            className="sr-only"
            aria-label={`${fighter.name} momentum`}
            value={charge}
            min={0}
            max={100}
          />
          <ChargeOrb charge={charge} paused={paused} />
          <span
            aria-hidden
            className="momentum-label relative bg-black/85 text-white text-xs leading-none tabular-nums"
          >
            {charge}%{charge === 100 && <Callout word="MAX!" paused={paused} />}
          </span>
        </div>
        <div
          dir="ltr"
          className={`fighter-name flex items-center border-2 bg-black px-1 py-1 text-xs sm:text-base font-black uppercase ${fighter.color.replace("bg-", "border-")} ${right ? "flex-row-reverse" : ""}`}
        >
          <span className={active ? "text-yellow-300" : "text-white/40"}>
            {show ? (right ? "<" : ">").repeat(active && attack ? 2 : 1) : ""}
          </span>
          <span className="hidden sm:inline">{fighter.name}</span>
          <span className="sm:hidden">{fighter.name.replace(/^The /, "")}</span>
        </div>
      </div>
    </div>
  );
});
