import type { FighterDef } from "../../../../../shared/fighter";
import type { MatchVerdict, NetworkTurn } from "../../hooks/useEngineStream";
import type { StageLayout } from "../../hooks/useStartMatch";

import { DialogueBox } from "../DialogueBox";
import { FighterSprite } from "../FighterSprite";
import { Callout } from "./Callout";
export function CombatStage({
  fighterA,
  fighterB,
  turn,
  rawText,
  following,
  onFollow,
  landed,
  paused,
  isComplete,
  verdict,
  userVote,
  intro,
  origins,
}: {
  fighterA: FighterDef;
  fighterB: FighterDef;
  turn: NetworkTurn;
  rawText: string;
  following: boolean;
  onFollow: (value: boolean) => void;
  landed: boolean;
  paused: boolean;
  isComplete: boolean;
  verdict: MatchVerdict | null;
  userVote: string | null;
  intro: boolean;
  origins: StageLayout["origins"];
}) {
  const isASpeaking = turn.speaker_id === fighterA.id;

  const playing = !intro && !isComplete;
  const turnWord =
    playing && turn.callout && rawText.length > turn.callout.offset
      ? turn.callout.kind === "counter"
        ? "COUNTER!"
        : "OBJECTION!"
      : null;
  const impact =
    playing && landed ? (turn.intent === "closing" ? "POW!" : "BAM!") : null;
  const speakerName = isASpeaking ? fighterA.name : fighterB.name;
  return (
    <>
      <div
        className={`flex items-start justify-between w-full h-full relative ${isComplete ? "opacity-60 blur-[1px]" : ""}`}
      >
        {[fighterA, fighterB].map((fighter, i) => {
          const active = turn.speaker_id === fighter.id;
          const word = active ? turnWord : impact;
          return (
            <div
              key={fighter.id}
              className={`stage-fighter ${word ? (active ? "lunge" : "hit") : ""}`}
            >
              <div className="callout-slot">
                {word && <Callout key={turn.id} word={word} paused={paused} />}
              </div>
              <FighterSprite
                fighter={fighter}
                isActive={intro || active}
                origin={origins[i]}
                paused={paused}
                facing={fighter === fighterA ? "right" : "left"}
                pointing={active && !!(turnWord || impact)}
                verdict={verdict}
                userVote={userVote}
              />
            </div>
          );
        })}
      </div>
      {playing && (
        <DialogueBox
          following={following}
          onFollow={onFollow}
          key={turn.id}
          speakerName={speakerName}
          color={isASpeaking ? fighterA.color : fighterB.color}
          punchlineStart={turn.punchlineStart}
          rawText={rawText}
          speakerSide={isASpeaking ? "left" : "right"}
        />
      )}
    </>
  );
}
