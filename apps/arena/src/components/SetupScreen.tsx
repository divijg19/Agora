import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import { type Matchup, useStartMatch } from "../hooks/useStartMatch";
import { fetchRoster, preload } from "../lib/api";
import {
  getFighterYOffset,
  SETUP_HEIGHT_VH,
  SETUP_X_OFFSET_IDLE,
  SETUP_X_OFFSET_SELECTED,
} from "../lib/spritePositioning";
import { Modal } from "./combat/Modal";
import { LoadingScreen } from "./LoadingScreen";
import { ModeToggle } from "./ModeToggle";
import {
  loadScenery,
  SetupParallaxBackground,
} from "./SetupParallaxBackground";

interface SetupScreenProps {
  initial: Matchup | null;
  onMatchStarted: (id: string, setup: Matchup) => void;
}

export function SetupScreen({ initial, onMatchStarted }: SetupScreenProps) {
  const { start, loadingStep, error } = useStartMatch(onMatchStarted);
  const [scenery, setScenery] = useState<HTMLImageElement[]>([]);
  const [roster, setRoster] = useState<FighterDef[]>([]);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [fighterA, setFighterA] = useState<FighterDef | null>(
    initial?.fighterA ?? null,
  );
  const [fighterB, setFighterB] = useState<FighterDef | null>(
    initial?.fighterB ?? null,
  );
  const [hoveredA, setHoveredA] = useState<FighterDef | null>(null);
  const [hoveredB, setHoveredB] = useState<FighterDef | null>(null);

  const [debateMode, setDebateMode] = useState<"manual" | "auto">(
    initial?.debateMode ?? "manual",
  );
  const [showModePanel, setShowModePanel] = useState(false);

  const randomTopics = [
    "Is AI dangerous?",
    "Remote work vs Office",
    "UBI vs Capitalism",
    "Simulation Theory",
  ];

  useEffect(() => {
    if (rosterError) return;
    let active = true;
    async function load() {
      const [fighters, images] = await Promise.all([
        fetchRoster(),
        loadScenery().catch(async () => {
          await preload(["/arena/Arena_Full.png"]);
          return [];
        }),
      ]);
      await preload(fighters.map((f) => f.animations.idle));
      if (active) {
        setScenery(images);
        setRoster(fighters);
        setFighterA((prev) => fighters.find((f) => f.id === prev?.id) ?? null);
        setFighterB((prev) => fighters.find((f) => f.id === prev?.id) ?? null);
      }
    }
    load().catch(() => {
      if (active) setRosterError("Unable to load the roster or arena artwork.");
    });
    return () => {
      active = false;
    };
  }, [rosterError]);

  const canStart =
    topic.trim().length >= 5 &&
    fighterA !== null &&
    fighterB !== null &&
    fighterA.id !== fighterB.id;
  const previewA = hoveredA || fighterA || roster[0];
  const previewB = hoveredB || fighterB || roster[1];
  const isASelected = hoveredA || fighterA;
  const isBSelected = hoveredB || fighterB;

  const handleRandomTopic = () => {
    const choice =
      randomTopics[Math.floor(Math.random() * randomTopics.length)];
    setTopic(choice);
  };

  if (rosterError)
    return (
      <LoadingScreen
        message={rosterError}
        retry={() => {
          setRosterError(null);
        }}
      />
    );
  if (!roster.length)
    return <LoadingScreen message="Connecting and loading fighters…" />;
  if (loadingStep) return <LoadingScreen message={loadingStep} />;

  const handleStart = async () => {
    if (!canStart || !fighterA || !fighterB) return;

    await start({ topic, fighterA, fighterB, debateMode });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="setup relative flex flex-col items-center h-full overflow-x-hidden overflow-y-auto z-10"
    >
      <SetupParallaxBackground images={scenery} />

      {/* GIANT SILHOUETTES (Background Layer) */}
      {/* Player 1 Silhouette (Left) */}
      <div
        className={`absolute left-0 bottom-0 w-1/2 pointer-events-none z-0 flex items-end justify-start overflow-visible ${
          fighterA ? "opacity-80" : "opacity-60"
        }`}
        style={{ height: `${SETUP_HEIGHT_VH}vh` }}
      >
        <motion.img
          src={previewA?.animations.idle}
          animate={{
            filter: isASelected
              ? "brightness(1) drop-shadow(0 0 30px rgba(60,130,255,0.5))"
              : "brightness(0)",
            x: isASelected ? -SETUP_X_OFFSET_SELECTED : -SETUP_X_OFFSET_IDLE,
            y: getFighterYOffset(previewA?.id ?? ""),
          }}
          transition={{ type: "spring", stiffness: 100, damping: 18, mass: 1 }}
          className="h-full w-auto max-w-none object-contain object-bottom pixelated origin-bottom"
          style={{ imageRendering: "pixelated" }}
        />
      </div>

      {/* Player 2 Silhouette (Right) */}
      <div
        className={`absolute right-0 bottom-0 w-1/2 pointer-events-none z-0 flex items-end justify-end overflow-visible ${
          fighterB ? "opacity-80" : "opacity-60"
        }`}
        style={{ height: `${SETUP_HEIGHT_VH}vh` }}
      >
        <motion.img
          src={previewB?.animations.idle}
          animate={{
            filter: isBSelected
              ? "brightness(1) drop-shadow(0 0 30px rgba(255,60,60,0.5))"
              : "brightness(0)",
            x: isBSelected ? SETUP_X_OFFSET_SELECTED : SETUP_X_OFFSET_IDLE,
            y: getFighterYOffset(previewB?.id ?? ""),
            scaleX: -1,
          }}
          transition={{ type: "spring", stiffness: 100, damping: 18, mass: 1 }}
          className="h-full w-auto max-w-none object-contain object-bottom pixelated origin-bottom"
          style={{ imageRendering: "pixelated" }}
        />
      </div>

      {/* FOREGROUND UI */}
      <div className="z-20 my-auto py-4 w-full max-w-5xl flex flex-col items-center">
        <h1 className="text-center px-14 text-2xl md:text-5xl lg:text-6xl text-arena-text mb-8 tracking-widest uppercase font-black italic drop-shadow-[0_5px_0_rgba(0,0,0,1)]">
          SELECT YOUR DUEL
        </h1>

        {/* Terminal Topic Input */}
        <div className="w-full max-w-3xl mb-5 bg-black/60 p-2 border border-white/10 backdrop-blur-md">
          <div className="flex justify-between items-center mb-1 px-1">
            <span className="text-sm text-gray-400 font-mono tracking-widest uppercase">
              {">_"} TOPIC OVERRIDE
            </span>
            <button
              type="button"
              onClick={handleRandomTopic}
              className="text-xs border border-gray-600 px-2 py-1 hover:bg-white hover:text-black transition-colors font-mono uppercase"
            >
              RANDOMIZE
            </button>
          </div>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Debate topic"
            maxLength={150}
            className="w-full bg-transparent text-lg md:text-2xl font-sans text-white focus:outline-white px-2 placeholder:text-white/70"
            placeholder="Is remote work destroying human culture?"
          />
        </div>

        {/* Debate Mode Panel Trigger (corner) */}
        <button
          type="button"
          onClick={() => setShowModePanel((s) => !s)}
          aria-haspopup="dialog"
          aria-label="Open debate mode"
          className="absolute top-2 right-2 z-30 p-2 bg-black/60 rounded-md border border-white/10 hover:bg-white/10"
        >
          ⚙️
        </button>

        {showModePanel && (
          <Modal label="Debate mode" onDismiss={() => setShowModePanel(false)}>
            <div className="bg-gray-900 p-3 rounded-md border border-white/10 shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300 uppercase font-mono">
                  Debate Mode
                </span>
                <button
                  type="button"
                  onClick={() => setShowModePanel(false)}
                  className="text-gray-400 hover:text-white"
                  aria-label="Close debate mode panel"
                >
                  ✕
                </button>
              </div>
              <ModeToggle value={debateMode} onChange={setDebateMode} />
            </div>
          </Modal>
        )}

        {/* Horizontal Bar Roster Menus */}
        <div
          className="flex w-full justify-between gap-4 md:gap-12 px-3 md:px-8"
          id="roster"
        >
          {/* Player 1 List */}
          <div className="flex flex-col gap-2 min-w-0 w-full">
            <h2 className="text-base md:text-2xl text-arena-blue mb-2 tracking-widest font-black uppercase border-b-2 border-arena-blue/30 pb-2 text-right">
              PLAYER 1
            </h2>
            {roster.map((f) => (
              <button
                type="button"
                key={`a-${f.id}`}
                aria-pressed={fighterA?.id === f.id}
                onClick={() => setFighterA(f)}
                onMouseEnter={() => setHoveredA(f)}
                onMouseLeave={() => setHoveredA(null)}
                disabled={fighterB?.id === f.id}
                className={`flex flex-1 items-center justify-between p-1 md:p-3 border-2 transition-all transform skew-x-[-10deg] ${
                  fighterA?.id === f.id
                    ? "border-arena-blue bg-arena-blue/20 md:translate-x-4"
                    : "border-gray-800 bg-black/80 hover:border-gray-400 opacity-70 hover:opacity-100 disabled:opacity-20"
                }`}
              >
                <div className="flex items-center gap-4 skew-x-10">
                  <span className="font-bold text-sm sm:text-xl uppercase sm:tracking-widest">
                    {f.name}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="hidden md:flex text-6xl text-gray-700 italic font-black items-center justify-center">
            VS
          </div>

          {/* Player 2 List */}
          <div className="flex flex-col gap-2 min-w-0 w-full">
            <h2 className="text-base md:text-2xl text-arena-red mb-2 tracking-widest font-black uppercase border-b-2 border-arena-red/30 pb-2 text-left">
              PLAYER 2
            </h2>
            {roster.map((f) => (
              <button
                type="button"
                key={`b-${f.id}`}
                aria-pressed={fighterB?.id === f.id}
                onClick={() => setFighterB(f)}
                onMouseEnter={() => setHoveredB(f)}
                onMouseLeave={() => setHoveredB(null)}
                disabled={fighterA?.id === f.id}
                className={`flex flex-1 items-center justify-between p-1 md:p-3 border-2 transition-all transform skew-x-10 ${
                  fighterB?.id === f.id
                    ? "border-arena-red bg-arena-red/20 md:-translate-x-4"
                    : "border-gray-800 bg-black/80 hover:border-gray-400 opacity-70 hover:opacity-100 disabled:opacity-20"
                }`}
              >
                <div className="flex items-center gap-4 skew-x-[-10deg] w-full justify-end">
                  <span className="font-bold text-sm sm:text-xl uppercase sm:tracking-widest">
                    {f.name}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="text-arena-red mt-6 font-bold bg-red-900/20 px-6 py-2 border border-arena-red"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleStart}
          disabled={!canStart}
          className="mt-5 text-lg sm:text-3xl px-3 sm:px-8 py-4 bg-white text-black font-black uppercase tracking-[0.2em] hover:bg-gray-300 transition-colors disabled:opacity-20 disabled:hover:bg-white z-20 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
        >
          {error ? "RETRY" : "ENTER ARENA"}
        </button>
      </div>
    </motion.div>
  );
}
