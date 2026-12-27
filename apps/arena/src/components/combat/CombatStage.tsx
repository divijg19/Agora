import { AnimatePresence, motion } from "framer-motion";
import type { FighterDef } from "../../../../../shared/fighter";
import type { MatchVerdict, NetworkTurn } from "../../hooks/useEngineStream";
import { useViewportHeight } from "../../hooks/useViewportHeight";
import { getCombatGroundYPixels } from "../../lib/spritePositioning";
import { CombatParallaxBackground } from "../CombatParallaxBackground";
import { DialogueBox } from "../DialogueBox";
import { FighterSprite } from "../FighterSprite";
export function CombatStage({
  fighterA,
  fighterB,
  turn,
  rawText,
  isComplete,
  verdict,
  userVote,
  activeCamera,
}: {
  fighterA: FighterDef;
  fighterB: FighterDef;
  turn: NetworkTurn;
  rawText: string;
  isComplete: boolean;
  verdict: MatchVerdict | null;
  userVote: string | null;
  activeCamera: string;
}) {
  const currentIntent = turn.intent,
    isASpeaking = turn.speaker_id === fighterA.id,
    isBSpeaking = !isASpeaking;
  const isAttack = currentIntent === "counter" || currentIntent === "rebuttal";
  const speakerName = isASpeaking ? fighterA.name : fighterB.name;
  const stageFighterPlacementStyle = {
    transform: `translateY(${getCombatGroundYPixels(useViewportHeight())}px)`,
  };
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
              isAttack={isAttack}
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
              backgroundSize: "100%",
              backgroundPosition: "center",
            }}
          />
        )}
      </AnimatePresence>
      {/* 2. MOVED DOWN: The Stage (Fighters) */}
      <AnimatePresence>
        {activeCamera === "profile" && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`flex items-start justify-between w-full h-full relative transition-all duration-300 ${
              isComplete ? "opacity-60 blur-[1px]" : "opacity-100"
            }`}
          >
            <div style={stageFighterPlacementStyle}>
              <FighterSprite
                fighter={fighterA}
                isActive={isASpeaking}
                facing="right"
                currentIntent={currentIntent}
                isBeingAttacked={isBSpeaking && isAttack}
                verdict={verdict}
                userVote={userVote}
              />
            </div>

            {/* Dialogue for the Left */}
            {!isComplete && isASpeaking && (
              <div className="absolute left-[8%] lg:left-[25%] top-36 lg:top-24 z-50 w-[84%] lg:w-[50%]">
                <DialogueBox
                  speakerName={fighterA.name}
                  rawText={rawText}
                  speakerSide="left"
                />
              </div>
            )}

            {/* Dialogue for the Right */}
            {!isComplete && isBSpeaking && (
              <div className="absolute right-[8%] lg:right-[25%] top-36 lg:top-24 z-50 w-[84%] lg:w-[50%]">
                <DialogueBox
                  speakerName={fighterB.name}
                  rawText={rawText}
                  speakerSide="right"
                />
              </div>
            )}

            <div style={stageFighterPlacementStyle}>
              <FighterSprite
                fighter={fighterB}
                isActive={isBSpeaking}
                facing="left"
                currentIntent={currentIntent}
                isBeingAttacked={isASpeaking && isAttack}
                verdict={verdict}
                userVote={userVote}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top-Down View Dialogue Box */}
      <AnimatePresence>
        {activeCamera === "topDown" && !isComplete && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 w-full max-w-4xl z-30"
          >
            <DialogueBox
              speakerName={speakerName}
              rawText={rawText}
              speakerSide="left"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
