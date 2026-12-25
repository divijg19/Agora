import { AnimatePresence, motion } from "framer-motion";
import { DialogueBox } from "../DialogueBox";

interface CombatEndgameProps {
  status: "idle" | "debating" | "judging" | "completed" | "error";
  errorMessage: string | null;
  onRestart: () => void;
  isIntroPlaying: boolean;
  isComplete: boolean;
  endgamePhase: "idle" | "deliberating" | "voting";
  showJudgeDeliberating: boolean;
}

export function CombatEndgame({
  status,
  errorMessage,
  onRestart,
  isIntroPlaying,
  isComplete,
  endgamePhase,
  showJudgeDeliberating,
}: CombatEndgameProps) {
  return (
    <>
      {status === "error" && (
        <div className="absolute inset-0 bg-black/80 z-95 flex flex-col items-center justify-center backdrop-blur-sm border-4 border-arena-red">
          <h1 className="text-6xl text-arena-red font-bold mb-6 tracking-widest uppercase animate-pulse">
            CONNECTION LOST
          </h1>
          <p className="text-2xl text-gray-300 mb-10 max-w-lg text-center">
            {errorMessage ??
              "The neural link to the Arena Engine has been severed. The debate cannot continue."}
          </p>
          <button
            type="button"
            onClick={onRestart}
            className="px-8 py-4 border-4 border-arena-red text-arena-red hover:bg-arena-red hover:text-black transition-colors font-bold text-2xl uppercase"
          >
            ABORT MATCH
          </button>
        </div>
      )}

      <div className="absolute inset-0 z-80 pointer-events-none">
        {!isIntroPlaying &&
          isComplete &&
          endgamePhase === "deliberating" &&
          showJudgeDeliberating && (
            <div className="absolute left-1/2 top-4 w-[70%] -translate-x-1/2">
              <DialogueBox
                speakerName="THE JUDGE"
                rawText="SILENCE. THE JUDGE IS DELIBERATING."
                isJudge
                onTypingComplete={() => {}}
                speakerSide="right"
              />
            </div>
          )}

        <AnimatePresence>
          {!isIntroPlaying &&
            isComplete &&
            endgamePhase === "deliberating" &&
            showJudgeDeliberating && (
              <motion.div
                initial={{ y: -500, opacity: 0, scale: 2 }}
                animate={{ y: -50, opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", damping: 12, stiffness: 50 }}
                className="absolute left-1/2 bottom-32 -translate-x-1/2 flex flex-col items-center pointer-events-none"
              >
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 3,
                    ease: "easeInOut",
                  }}
                  className="text-9xl drop-shadow-[0_0_30px_rgba(253,186,116,0.75)] mb-6"
                >
                  ⚖️
                </motion.div>
                <h2 className="text-3xl text-white font-black tracking-[0.5em] uppercase drop-shadow-lg">
                  SILENCE
                </h2>
                <p className="text-xl text-yellow-500 tracking-widest mt-2 animate-pulse">
                  THE JUDGE IS DELIBERATING
                </p>
              </motion.div>
            )}
        </AnimatePresence>
      </div>
    </>
  );
}
