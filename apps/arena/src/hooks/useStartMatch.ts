import { useEffect, useRef, useState } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import { checkEngineHealth, preload, startMatch } from "../lib/api";

export interface StageLayout {
  images: HTMLImageElement[];
  origins: { x: number; y: number; height: number }[];
}
export interface Matchup {
  stage: StageLayout;
  topic: string;
  fighterA: FighterDef;
  fighterB: FighterDef;
  debateMode: "manual" | "auto";
}

export function useStartMatch(onStarted: (id: string, setup: Matchup) => void) {
  const pending = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const [loadingStep, setLoadingStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function start(setup: Matchup) {
    if (pending.current) return;
    pending.current = true;
    const { fighterA, fighterB } = setup;
    const topic = setup.topic.trim();
    setError(null);
    try {
      setLoadingStep("Checking connection and preparing the stage…");
      await Promise.all([
        checkEngineHealth(),
        preload([
          fighterA.animations.idle,
          fighterA.animations.pointing,
          fighterB.animations.idle,
          fighterB.animations.pointing,
          ...(setup.stage.images.length ? [] : ["/arena/Arena_Full.png"]),
        ]),
      ]);

      if (!active.current) return;
      setLoadingStep("Creating match...");
      const matchId = await startMatch({
        topic,
        fighter_a: fighterA.id,
        fighter_b: fighterB.id,
      });

      if (active.current) onStarted(matchId, { ...setup, topic });
    } catch (err) {
      if (!active.current) return;
      const message =
        err instanceof Error
          ? err.message
          : "Failed to connect to the Arena Engine.";
      setError(message);

      pending.current = false;
      setLoadingStep(null);
    }
  }
  return { start, loadingStep, error };
}
