import { motion } from "framer-motion";
import { useCallback, useState } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import { useDebatePlayback } from "../hooks/useDebatePlayback";
import { useEngineStream } from "../hooks/useEngineStream";
import { type Matchup, useStartMatch } from "../hooks/useStartMatch";
import { ArgumentText } from "./ArgumentText";
import { CombatControls } from "./combat/CombatControls";
import { CombatStage } from "./combat/CombatStage";
import { FighterHUD } from "./combat/FighterHUD";
import { VerdictModal } from "./combat/VerdictModal";
import { LoadingScreen } from "./LoadingScreen";
import { SpriteTransitionBridge } from "./SpriteTransitionBridge";

interface CombatScreenProps {
  matchId: string;
  topic: string;
  fighterA: FighterDef;
  fighterB: FighterDef;
  debateMode: "manual" | "auto";
  onUpdateDebateMode: (mode: "manual" | "auto") => void;
  onRestart: () => void;
  onMatchStarted: (id: string, setup: Matchup) => void;
}
export function CombatScreen({
  matchId,
  topic,
  fighterA,
  fighterB,
  debateMode,
  onUpdateDebateMode,
  onRestart,
  onMatchStarted,
}: CombatScreenProps) {
  const retry = useStartMatch(onMatchStarted);
  const { turns, error, verdict, judging } = useEngineStream(
    matchId,
    fighterA.id,
    fighterB.id,
  );
  const [intro, setIntro] = useState(true);
  const reveal = useCallback(() => setIntro(false), []);
  const [paused, setPaused] = useState(false);
  const [userVote, setUserVote] = useState<string | null>(null);
  const [cameraRoll] = useState(() =>
    Array.from({ length: 6 }, () => Math.random()),
  );
  const { turn, index, displayed, advance, caughtUp } = useDebatePlayback(
    turns,
    paused || intro,
    debateMode === "auto",
  );
  if (error)
    return (
      <div role="alert" className="h-full p-4 overflow-y-auto text-center">
        <h1 className="text-3xl text-arena-red">{retry.error ?? error}</h1>
        <p className="my-3">
          {topic} · {fighterA.name} vs {fighterB.name}
        </p>
        <button
          type="button"
          className="mx-3 my-2 bg-arena-blue px-6 py-3"
          disabled={!!retry.loadingStep}
          onClick={() => retry.start({ topic, fighterA, fighterB, debateMode })}
        >
          {retry.loadingStep ?? "RETRY MATCHUP"}
        </button>
        <button
          type="button"
          className="my-5 bg-white text-black px-6 py-3"
          disabled={!!retry.loadingStep}
          onClick={onRestart}
        >
          RETURN TO SETUP
        </button>
        {turns.map((t) => (
          <p key={t.id} className="mx-auto max-w-3xl mb-4 text-left">
            <strong>{t.speaker_id}: </strong>
            <ArgumentText
              text={t.text}
              start={t.punchlineStart}
              color={
                t.speaker_id === fighterA.id ? fighterA.color : fighterB.color
              }
            />
          </p>
        ))}
      </div>
    );
  if (!turn)
    return <LoadingScreen message="Waiting for the opening argument…" />;
  if (intro)
    return (
      <SpriteTransitionBridge
        fighterA={fighterA}
        fighterB={fighterB}
        onTransitionComplete={reveal}
      />
    );
  const isComplete = (judging || !!verdict) && caughtUp;
  const isKO = !!userVote;
  const isAttack = turn.intent === "counter" || turn.intent === "rebuttal";
  const topDown =
    !isComplete &&
    (turn.intent === "closing" || turn.intent === "rebuttal") &&
    cameraRoll[index] > 0.7;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={
        isKO
          ? {
              x: [-15, 15, -10, 10, -5, 5, 0],
              y: [-5, 5, -5, 5, 0],
              opacity: 1,
            }
          : isAttack
            ? { x: [-5, 5, -5, 5, 0], y: [-2, 2, -2, 2, 0], opacity: 1 }
            : { x: 0, y: 0, opacity: 1 }
      }
      transition={
        isKO
          ? { duration: 0.8, ease: "easeOut" }
          : isAttack
            ? { duration: 0.4 }
            : { duration: 0.5 }
      }
      className="w-full mx-auto flex flex-col h-full relative z-10"
    >
      <CombatStage
        fighterA={fighterA}
        fighterB={fighterB}
        turn={turn}
        rawText={displayed}
        isComplete={isComplete}
        verdict={verdict}
        userVote={userVote}
        activeCamera={topDown ? "topDown" : "profile"}
      />
      {[fighterA, fighterB].map((f) => {
        const charge = turns
          .slice(0, index + 1)
          .reduce(
            (sum, t) =>
              sum +
              (t.speaker_id === f.id
                ? ["counter", "rebuttal"].includes(t.intent)
                  ? 40
                  : 10
                : t.intent === "counter"
                  ? 10
                  : 0),
            0,
          );
        return (
          <FighterHUD
            key={f.id}
            fighter={f}
            right={f === fighterB}
            active={turn.speaker_id === f.id}
            attack={isAttack}
            charge={isKO ? 0 : Math.min(charge, 100)}
            defeated={isKO && verdict?.winner_id !== f.id}
            show={!isComplete || (isKO && verdict?.winner_id === f.id)}
          />
        );
      })}
      <div className="match-topic absolute left-1/2 -translate-x-1/2 text-center z-30">
        <h1 title={topic} className="text-xl uppercase truncate">
          {topic}
        </h1>
        {!isComplete && <p>TURN {index + 1}</p>}
      </div>
      {isComplete ? (
        <VerdictModal
          topic={topic}
          fighterA={fighterA}
          fighterB={fighterB}
          verdict={verdict}
          networkTurns={turns}
          userVote={userVote}
          setUserVote={setUserVote}
          onRestart={onRestart}
        />
      ) : (
        <CombatControls
          isPaused={paused}
          setIsPaused={setPaused}
          debateMode={debateMode}
          onUpdateDebateMode={onUpdateDebateMode}
          onRestart={onRestart}
          advance={advance}
        />
      )}
    </motion.div>
  );
}
