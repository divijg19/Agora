import { Pause } from "lucide-react";
import { ModeToggle } from "../ModeToggle";
import { Modal } from "./Modal";
export function CombatControls({
  isPaused,
  setIsPaused,
  debateMode,
  onUpdateDebateMode,
  onRestart,
  advance,
}: {
  isPaused: boolean;
  setIsPaused: (v: boolean) => void;
  debateMode: "auto" | "manual";
  onUpdateDebateMode: (v: "auto" | "manual") => void;
  onRestart: () => void;
  advance?: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Pause debate"
        onClick={() => setIsPaused(true)}
        className="absolute bottom-2 left-1/2 -translate-x-1/2 z-60 size-12 bg-black/75 border border-white/30 hover:bg-black rounded-sm grid place-items-center"
      >
        <Pause size={22} />
      </button>
      {isPaused && (
        <Modal label="Pause menu" onDismiss={() => setIsPaused(false)}>
          <div className="bg-gray-900 border-4 border-white/20 p-3 sm:p-6 flex flex-col items-center gap-4 text-center">
            <h2 className="text-2xl sm:text-4xl font-black tracking-widest">
              DEBATE PAUSED
            </h2>
            <div className="w-full max-w-2xl grid gap-4 sm:grid-cols-[1fr_auto] items-start">
              <div className="flex flex-col gap-3 w-full sm:min-w-55">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="px-6 py-3 bg-white text-black font-bold uppercase rounded-sm hover:bg-gray-200 transition-colors"
                >
                  RESUME
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="px-6 py-3 bg-arena-red/20 border border-arena-red text-arena-red font-bold uppercase rounded-sm hover:bg-arena-red hover:text-white transition-colors"
                >
                  RESTART
                </button>
              </div>

              <div className="mx-auto max-w-full bg-black/40 border border-white/10 rounded-sm p-1">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs text-gray-300 uppercase font-mono">
                    Debate Mode
                  </span>
                </div>
                <ModeToggle
                  value={debateMode}
                  onChange={(m) => {
                    if (typeof onUpdateDebateMode === "function")
                      onUpdateDebateMode(m);
                  }}
                />
              </div>
            </div>
          </div>
        </Modal>
      )}
      {advance && (
        <div className="absolute bottom-2 right-2 z-60">
          <button
            type="button"
            onClick={advance}
            className="px-3 min-h-12 py-2 bg-white text-black font-bold uppercase rounded-sm border border-gray-300 shadow-lg min-w-16 text-center text-[1.05rem]"
          >
            NEXT
          </button>
        </div>
      )}
    </>
  );
}
