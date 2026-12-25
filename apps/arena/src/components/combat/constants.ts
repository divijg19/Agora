import type { FighterDef } from "../../types/fighter";

export const CHEVRON_DOUBLE_INTENTS = new Set([
  "attack",
  "counter",
  "rebuttal",
  "objection",
  "special",
]);

export const AGGRESSIVE_INTENTS = new Set(["attack", "counter", "objection"]);

export const ORB_FLAME_TONGUES: Array<{
  id: string;
  className?: string;
  delay: string;
  duration: string;
}> = [
  { id: "north-west", delay: "0s", duration: "1.8s" },
  {
    id: "north",
    className: "left-[34%] top-[6%] h-[58%] w-[14%] rotate-[-8deg]",
    delay: "0.16s",
    duration: "1.55s",
  },
  {
    id: "south",
    className: "right-[34%] top-[6%] h-[58%] w-[14%] rotate-[8deg]",
    delay: "0.28s",
    duration: "1.55s",
  },
  {
    id: "north-east",
    className: "right-[12%] top-[16%] h-[42%] w-[12%] rotate-[22deg]",
    delay: "0.42s",
    duration: "1.8s",
  },
];

export const ORB_INNER_FLAMES = [
  {
    id: "inner-left",
    className: "left-[8%] top-[20%] h-[35%] w-[10%] rotate-[-15deg]",
    delay: "0.05s",
    duration: "2.2s",
  },
  {
    id: "inner-center",
    className: "left-[40%] top-[10%] h-[48%] w-[10%] rotate-[0deg]",
    delay: "0.2s",
    duration: "2.0s",
  },
  {
    id: "inner-right",
    className: "right-[8%] top-[20%] h-[35%] w-[10%] rotate-[15deg]",
    delay: "0.35s",
    duration: "2.2s",
  },
] as const;

export const STAGE_PROGRESSION = [
  { speedMult: 1.0, opacityMult: 0.8, scaleMult: 0.9 },
  { speedMult: 1.02, opacityMult: 0.82, scaleMult: 0.92 },
  { speedMult: 1.04, opacityMult: 0.84, scaleMult: 0.94 },
  { speedMult: 1.06, opacityMult: 0.86, scaleMult: 0.96 },
  { speedMult: 1.08, opacityMult: 0.88, scaleMult: 0.98 },
  { speedMult: 1.1, opacityMult: 0.9, scaleMult: 1.0 },
  { speedMult: 1.12, opacityMult: 0.92, scaleMult: 1.02 },
  { speedMult: 1.14, opacityMult: 0.94, scaleMult: 1.04 },
  { speedMult: 1.16, opacityMult: 0.96, scaleMult: 1.06 },
  { speedMult: 1.18, opacityMult: 0.98, scaleMult: 1.08 },
  { speedMult: 1.2, opacityMult: 1.0, scaleMult: 1.1 },
] as const;

export function getVotePortraitFrame(fighter: FighterDef, isMirrored = false) {
  const spriteFolder = fighter.id.charAt(0).toUpperCase() + fighter.id.slice(1);
  const idleHeadshot =
    fighter.animations?.idle ??
    `/sprites/${spriteFolder}/${spriteFolder}_Idle.gif`;

  const isEconomist = fighter.id === "economist";
  const isDoomer = fighter.id === "doomer";

  const topOffset = isMirrored
    ? isEconomist
      ? "-40%"
      : "-60%"
    : isEconomist
      ? "-35%"
      : "-65%";

  const horizontalOffset = isMirrored
    ? isDoomer
      ? "2.0%"
      : isEconomist
        ? "-2.5%"
        : "-3.5%"
    : isDoomer
      ? "-2.0%"
      : isEconomist
        ? "2.5%"
        : "3.0%";

  return { idleHeadshot, topOffset, horizontalOffset, isMirrored };
}

const rgba = (rgb: [number, number, number], a = 1) =>
  `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;

const BLUE_STOPS: [number, number, number][] = [
  [191, 219, 254],
  [96, 165, 250],
  [59, 130, 246],
  [37, 99, 235],
];
const ORANGE_STOPS: [number, number, number][] = [
  [253, 186, 116],
  [249, 115, 22],
  [234, 88, 12],
  [154, 52, 18],
];

export function colorsForCharge(charge: number) {
  const clamped = Math.max(0, Math.min(100, charge));

  let s0: [number, number, number];
  let s1: [number, number, number];
  let s2: [number, number, number];
  let s3: [number, number, number];
  if (clamped < 70) {
    [s0, s1, s2, s3] = BLUE_STOPS;
  } else {
    [s0, s1, s2, s3] = ORANGE_STOPS;
  }

  const fillGradient = `linear-gradient(180deg, ${rgba(s0, 0.98)} 0%, ${rgba(s1, 0.95)} 24%, ${rgba(s2, 0.9)} 64%, ${rgba(s3, 0.98)} 100%)`;

  let fA: [number, number, number];
  let fB: [number, number, number];
  let fC: [number, number, number];
  if (clamped < 70) {
    fA = [37, 99, 235];
    fB = [59, 130, 246];
    fC = [147, 197, 253];
  } else if (clamped < 100) {
    fA = [234, 88, 12];
    fB = [249, 115, 22];
    fC = [253, 186, 116];
  } else {
    fA = [154, 52, 18];
    fB = [194, 65, 12];
    fC = [234, 88, 12];
  }

  return {
    fillGradient,
    flameGradient: `linear-gradient(to top, ${rgba(fA, 0.95)} 0%, ${rgba(fB, 0.9)} 42%, ${rgba(fC, 0.72)} 76%, transparent 100%)`,
    coreGradient: `radial-gradient(circle at 50% 50%, ${rgba(fC, 0.9)} 0%, ${rgba(fB, 0.6)} 30%, ${rgba(fA, 0.2)} 70%, transparent 100%)`,
    coronaGradient: `radial-gradient(circle at 50% 50%, ${rgba(fB, 0.5)} 0%, ${rgba(fA, 0.2)} 50%, transparent 70%)`,
    backFlameGradient: `radial-gradient(ellipse at 50% 58%, ${rgba(fC, 0.95)} 0%, ${rgba(fB, 0.82)} 18%, ${rgba(fA, 0.55)} 38%, ${rgba(fA, 0.2)} 58%, transparent 76%)`,
    bottomCoronaGradient: `radial-gradient(ellipse at 50% 62%, ${rgba(fC, 0.9)} 0%, ${rgba(fB, 0.78)} 18%, ${rgba(fA, 0.45)} 42%, transparent 74%)`,
    rimGlowGradient: `radial-gradient(circle at 50% 50%, ${rgba(fC, 0.78)} 0%, ${rgba(fB, 0.42)} 34%, transparent 72%)`,
    tongueGradient: `linear-gradient(to top, ${rgba(fA, 0.98)} 0%, ${rgba(fB, 0.9)} 34%, ${rgba(fC, 0.55)} 76%, transparent 100%)`,
    highGlow: `radial-gradient(circle at 50% 50%, ${rgba(fC, 0.95)} 0%, ${rgba(fB, 0.62)} 32%, transparent 72%)`,
  };
}
