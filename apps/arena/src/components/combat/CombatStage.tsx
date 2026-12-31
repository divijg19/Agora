import { AnimatePresence, motion } from "framer-motion";
import type { FighterDef } from "../../../../../shared/fighter";
import type { MatchVerdict, NetworkTurn } from "../../hooks/useEngineStream";
import { CombatParallaxBackground } from "../CombatParallaxBackground";
import { DialogueBox } from "../DialogueBox";
import { FighterSprite } from "../FighterSprite";
import { Callout } from "./Callout";
export function CombatStage({
  fighterA,
  fighterB,
  turn,
  rawText,
  landed,
  paused,
  isComplete,
  verdict,
  userVote,
  activeCamera,
}: {
  fighterA: FighterDef;
  fighterB: FighterDef;
  turn: NetworkTurn;
  rawText: string;
  landed: boolean;
  paused: boolean;
  isComplete: boolean;
  verdict: MatchVerdict | null;
  userVote: string | null;
  activeCamera: string;
}) {
  const isASpeaking = turn.speaker_id === fighterA.id;
  const isBSpeaking = !isASpeaking;
  const turnWord =
    turn.intent === "counter"
      ? "COUNTER!"
      : turn.intent === "rebuttal"
        ? "OBJECTION!"
        : null;
  const impact = turn.intent === "closing" ? "POW!" : "BAM!";
  const speakerName = isASpeaking ? fighterA.name : fighterB.name;
  return (
    <>
      {/* --- CAMERA SYSTEM --- */}
      <AnimatePresence mode="wait">
        {activeCamera === "profile" ? (
          <motion.div
            key="camera-profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none"
          >
            <CombatParallaxBackground
              isASpeaking={isASpeaking}
              isBSpeaking={isBSpeaking}
            />
          </motion.div>
        ) : (
          <motion.div
            key="camera-topdown"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{
              opacity: 1,
              scale: 1,
              x: ["0%", "-5%", "0%"],
              y: ["0%", "5%", "0%"],
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.5 },
              scale: { duration: 0.5 },
              x: { repeat: Infinity, duration: 20, ease: "linear" },
              y: { repeat: Infinity, duration: 25, ease: "linear" },
            }}
            className="absolute inset-[-10%] w-[120%] h-[120%] -z-10 pointer-events-none"
            style={{
              backgroundImage: 'url("/arena/Arena_Full.png")',
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}
      </AnimatePresence>
      {/* Keep fighters mounted when the background camera changes. */}
      <div
        className={`flex items-start justify-between w-full h-full relative ${isComplete ? "opacity-60 blur-[1px]" : ""}`}
      >
        {[fighterA, fighterB].map((fighter) => {
          const active = turn.speaker_id === fighter.id;
          const word = active ? turnWord : landed ? impact : null;
          return (
            <div
              key={fighter.id}
              className={`stage-fighter ${landed && !active ? "hit" : ""}`}
            >
              <div className="callout-slot">
                {!isComplete && word && (
                  <Callout key={turn.id} word={word} paused={paused} />
                )}
              </div>
              <FighterSprite
                fighter={fighter}
                isActive={active}
                facing={fighter === fighterA ? "right" : "left"}
                pointing={active && landed}
                verdict={verdict}
                userVote={userVote}
              />
            </div>
          );
        })}
      </div>
      {!isComplete && (
        <div className="match-dialogue absolute z-30">
          <DialogueBox
            key={turn.id}
            speakerName={speakerName}
            color={isASpeaking ? fighterA.color : fighterB.color}
            punchlineStart={turn.punchlineStart}
            rawText={rawText}
            speakerSide={isASpeaking ? "left" : "right"}
          />
        </div>
      )}
    </>
  );
}
