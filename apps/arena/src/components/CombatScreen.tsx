import * as m from "framer-motion/m";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { FighterDef } from "../../../../shared/fighter";
import { useDebatePlayback } from "../hooks/useDebatePlayback";
import { useEngineStream } from "../hooks/useEngineStream";
import { type Matchup, useStartMatch } from "../hooks/useStartMatch";
import { hasLanded, momentum } from "../lib/momentum";
import { ArenaScenery } from "./ArenaScenery";
import { ArgumentText } from "./ArgumentText";
import { CombatControls } from "./combat/CombatControls";
import { CombatStage } from "./combat/CombatStage";
import { FighterHUD } from "./combat/FighterHUD";
import { VerdictModal } from "./combat/VerdictModal";
import { LoadingScreen } from "./LoadingScreen";
import { VersusBanner } from "./VersusBanner";

interface CombatScreenProps {
  matchId: string;
  stage: Matchup["stage"];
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
  stage,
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
  const { turn, index, displayed, advance, caughtUp, following, onFollow } =
    useDebatePlayback(turns, paused || intro, debateMode === "auto");
  const combat = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!paused || !combat.current) return;
    // Suspend the in-flight camera transition and HUD effects as well as
    // the timers. Do not restart finished effects on resume.
    const animations = combat.current
      .getAnimations({ subtree: true })
      .filter((a) => a.playState === "running");
    for (const animation of animations) animation.pause();
    return () => {
      for (const animation of animations)
        if (animation.playState === "paused") animation.play();
    };
  }, [paused]);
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
          onClick={() =>
            retry.start({
              topic,
              fighterA,
              fighterB,
              debateMode,
              stage: { ...stage, origins: [] },
            })
          }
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
  const isComplete = (judging || !!verdict) && caughtUp;
  const isKO = !!userVote;
  const landed = hasLanded(turn, displayed.length);
  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="combat w-full mx-auto flex flex-col h-full relative z-10"
      ref={combat}
      data-paused={paused}
      data-pan={
        intro || isComplete ? null : turn.speaker_id === fighterA.id ? 1 : 2
      }
    >
      <ArenaScenery images={stage.images} />
      <CombatStage
        fighterA={fighterA}
        fighterB={fighterB}
        turn={turn}
        rawText={displayed}
        following={following}
        onFollow={onFollow}
        paused={paused}
        landed={landed}
        isComplete={isComplete}
        verdict={verdict}
        userVote={userVote}
        intro={intro}
        origins={stage.origins}
      />
      {intro ? (
        <VersusBanner
          leftName={fighterA.name}
          rightName={fighterB.name}
          onHidden={reveal}
        />
      ) : (
        <>
          {[fighterA, fighterB].map((f) => {
            const charge = momentum(turns, index, displayed.length, f.id);
            return (
              <FighterHUD
                key={f.id}
                fighter={f}
                right={f === fighterB}
                active={turn.speaker_id === f.id}
                attack={!isComplete && landed}
                paused={paused}
                charge={charge}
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
        </>
      )}
    </m.div>
  );
}
