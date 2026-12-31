import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { FighterDef } from "../../../../../shared/fighter";
import type { MatchVerdict, NetworkTurn } from "../../hooks/useEngineStream";
import { ArgumentText } from "../ArgumentText";
import { getVotePortraitFrame } from "./constants";
import { Modal } from "./Modal";
export function VerdictModal({
  topic,
  fighterA,
  fighterB,
  verdict,
  networkTurns,
  onRestart,
  userVote,
  setUserVote,
}: {
  topic: string;
  fighterA: FighterDef;
  fighterB: FighterDef;
  verdict: MatchVerdict | null;
  networkTurns: NetworkTurn[];
  onRestart: () => void;
  userVote: string | null;
  setUserVote: (id: string) => void;
}) {
  const [showVerdictModal, setShowVerdictModal] = useState(true);
  const [showVotePrompt, setShowVotePrompt] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowVotePrompt(true), 2200);
    return () => clearTimeout(timer);
  }, []);
  const fighterAId = fighterA.id,
    fighterBId = fighterB.id;
  const fighterABorderClass = fighterA.color.replace("bg-", "border-"),
    fighterBBorderClass = fighterB.color.replace("bg-", "border-");
  const fighterAPortrait = getVotePortraitFrame(fighterA),
    fighterBPortrait = getVotePortraitFrame(fighterB, true);
  const winnerName =
    verdict?.winner_id === fighterA.id ? fighterA.name : fighterB.name;
  return (
    <>
      {showVerdictModal && (
        <Modal
          key={
            userVote
              ? "verdict"
              : showVotePrompt && verdict
                ? "vote"
                : "waiting"
          }
          label={
            userVote
              ? "Verdict"
              : showVotePrompt && verdict
                ? "Cast your vote"
                : "Deliberating"
          }
        >
          <div className="verdict-panel mx-auto max-w-5xl bg-gray-900 border-4 border-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.3)] overflow-hidden flex flex-col">
            <div
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Start keyboard navigation at the top of the scrollable result.
              tabIndex={0}
              className="flex-1 overflow-y-auto p-3 md:p-8"
            >
              {!verdict || (!userVote && !showVotePrompt) ? (
                <div className="min-h-full flex flex-col items-center justify-center py-8 text-center">
                  <div className="mb-8 flex flex-col items-center gap-4">
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 2.5,
                        ease: "easeInOut",
                      }}
                      className="text-7xl md:text-8xl drop-shadow-[0_0_30px_rgba(253,186,116,0.75)]"
                    >
                      ⚖️
                    </motion.div>
                    <h2 className="text-3xl md:text-4xl text-white font-black tracking-[0.45em] uppercase drop-shadow-lg">
                      SILENCE
                    </h2>
                  </div>

                  <div className="w-full max-w-3xl border-4 border-yellow-500/40 bg-black/30 p-3 md:p-10 shadow-[0_0_40px_rgba(234,179,8,0.12)]">
                    <h3 className="text-xl md:text-2xl text-yellow-500 uppercase tracking-[0.35em] mb-4">
                      THE JUDGE IS DELIBERATING
                    </h3>
                    <p className="text-lg md:text-xl text-gray-200 leading-relaxed max-w-2xl mx-auto">
                      Weighing the arguments…
                    </p>
                  </div>
                </div>
              ) : !userVote && showVotePrompt ? (
                <div className="flex min-h-full flex-col items-center justify-center py-2 md:py-6 text-center">
                  <h2 className="text-3xl md:text-4xl text-arena-text mb-2 tracking-widest uppercase text-center">
                    THE DEBATE HAS CONCLUDED
                  </h2>
                  <p className="text-xl text-yellow-500 mb-8 animate-pulse text-center">
                    WHO WON? CAST YOUR VOTE.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    <motion.button
                      type="button"
                      onClick={() => setUserVote(fighterA.id)}
                      whileHover={{ scale: 1.05, y: -5 }}
                      className={`px-2 py-3 md:px-8 md:py-6 border-[6px] ${fighterABorderClass} bg-neutral-900 hover:bg-neutral-800 transition-colors flex flex-col items-center w-full`}
                    >
                      <div className="w-24 h-24 bg-gray-900 border-2 border-gray-700 relative overflow-hidden shrink-0 mb-2">
                        <img
                          src={fighterAPortrait.idleHeadshot}
                          alt={`${fighterA.name} idle headshot`}
                          className="absolute left-1/2 -translate-x-1/2 max-w-none object-contain pixelated"
                          style={{
                            imageRendering: "pixelated",
                            height: "400%",
                            top: fighterAPortrait.topOffset,
                            width: "auto",
                            transform: `translateX(${fighterAPortrait.horizontalOffset})${fighterAPortrait.isMirrored ? " scaleX(-1)" : ""}`,
                          }}
                        />
                      </div>
                      <span className="text-xl font-bold uppercase">
                        {fighterA.name}
                      </span>
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={() => setUserVote(fighterB.id)}
                      whileHover={{ scale: 1.05, y: -5 }}
                      className={`px-2 py-3 md:px-8 md:py-6 border-[6px] ${fighterBBorderClass} bg-neutral-900 hover:bg-neutral-800 transition-colors flex flex-col items-center w-full`}
                    >
                      <div className="w-24 h-24 bg-gray-900 border-2 border-gray-700 relative overflow-hidden shrink-0 mb-2">
                        <img
                          src={fighterBPortrait.idleHeadshot}
                          alt={`${fighterB.name} idle headshot`}
                          className="absolute left-1/2 -translate-x-1/2 max-w-none object-contain pixelated"
                          style={{
                            imageRendering: "pixelated",
                            height: "400%",
                            top: fighterBPortrait.topOffset,
                            width: "auto",
                            transform: `translateX(${fighterBPortrait.horizontalOffset})${fighterBPortrait.isMirrored ? " scaleX(-1)" : ""}`,
                          }}
                        />
                      </div>
                      <span className="text-xl font-bold uppercase">
                        {fighterB.name}
                      </span>
                    </motion.button>
                  </div>
                </div>
              ) : userVote ? (
                <>
                  <div className="flex flex-col md:flex-row gap-4 md:gap-0 justify-between items-center border-b-2 border-yellow-500/30 pb-4 mb-6">
                    <h2 className="text-3xl md:text-4xl text-yellow-500 text-center grow uppercase">
                      Winner: {winnerName}
                    </h2>
                    <div
                      className={`px-4 py-2 border-2 uppercase font-bold ${userVote === verdict.winner_id ? "border-arena-green text-arena-green" : "border-arena-red text-arena-red"}`}
                    >
                      {userVote === verdict.winner_id
                        ? "YOU AGREED"
                        : "JUDGE DISAGREES"}
                    </div>
                  </div>

                  <p className="text-xl md:text-2xl mb-8 leading-relaxed text-center font-bold">
                    "{verdict.punchline_reasoning}"
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div
                      className={`p-4 border-2 ${verdict.winner_id === fighterA.id ? "border-arena-green" : "border-arena-red"}`}
                    >
                      <h3 className="text-xl font-bold mb-2 uppercase text-gray-400">
                        {fighterA.name} Critique:
                      </h3>
                      <p className="text-lg text-gray-300 leading-relaxed">
                        {verdict.fighter_a_critique}
                      </p>
                    </div>
                    <div
                      className={`p-4 border-2 ${verdict.winner_id === fighterB.id ? "border-arena-green" : "border-arena-red"}`}
                    >
                      <h3 className="text-xl font-bold mb-2 uppercase text-gray-400">
                        {fighterB.name} Critique:
                      </h3>
                      <p className="text-lg text-gray-300 leading-relaxed">
                        {verdict.fighter_b_critique}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => setShowVerdictModal(false)}
                      className="px-6 py-3 border-2 border-gray-400 text-gray-300 hover:text-white hover:border-white transition-colors uppercase"
                    >
                      CLOSE & REVIEW DEBATE
                    </button>
                    <button
                      type="button"
                      onClick={onRestart}
                      className="px-6 py-3 border-2 border-arena-blue text-arena-blue hover:bg-arena-blue hover:text-white transition-colors font-bold uppercase"
                    >
                      START NEW DUEL
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </Modal>
      )}

      {!showVerdictModal && (
        <Modal label="Debate transcript">
          <div className="transcript flex flex-col bg-black/95">
            {/* Sticky Header */}
            <div className="transcript-header flex flex-wrap gap-3 justify-between items-center px-4 py-3 border-b-4 border-gray-800 bg-black/90 z-20 shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
              <div>
                <h2 className="text-3xl text-gray-400 uppercase tracking-widest font-black">
                  DEBATE TRANSCRIPT
                </h2>
                <p className="text-lg text-gray-500 mt-1">Topic: {topic}</p>
              </div>
              <button
                type="button"
                onClick={onRestart}
                className="px-4 py-2 border-4 border-arena-blue text-arena-blue hover:bg-arena-blue hover:text-black transition-all text-xl font-bold tracking-widest"
              >
                START NEW DUEL
              </button>
            </div>

            {/* Scrollable Timeline Area */}
            <div
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Allow keyboard scrolling through the transcript.
              tabIndex={0}
              className="flex-1 overflow-y-auto p-3 md:p-8 relative"
            >
              {/* The Center Spine */}
              <div className="hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 bg-gray-800 opacity-50 z-0" />

              <div className="flex flex-col gap-6 md:gap-16 max-w-5xl mx-auto relative z-10 py-10">
                {networkTurns.map((turn) => {
                  const isFighterA = turn.speaker_id === fighterAId;
                  const speakerName = isFighterA
                    ? fighterA.name
                    : fighterB.name;
                  const borderColor = isFighterA
                    ? fighterA.color.replace("bg-", "border-")
                    : fighterB.color.replace("bg-", "border-");
                  const textColor = isFighterA
                    ? fighterA.color.replace("bg-", "text-")
                    : fighterB.color.replace("bg-", "text-");

                  return (
                    <div
                      key={turn.id}
                      className={`flex w-full relative ${isFighterA ? "justify-start" : "justify-end"}`}
                    >
                      {/* The Timeline Node (Dot on the center spine) */}
                      <div
                        className="hidden md:block absolute left-1/2 top-8 -translate-x-1/2 w-6 h-6 rounded-full bg-black border-4 z-20 shadow-[0_0_15px_rgba(0,0,0,1)]"
                        style={{
                          borderColor: isFighterA ? "#3c82ff" : "#ff3c3c",
                        }}
                      />

                      {/* The Argument Card */}
                      <div
                        className={`w-full md:w-[45%] flex flex-col ${isFighterA ? "md:items-end md:text-right" : "items-start text-left"}`}
                      >
                        {/* Metadata */}
                        <div
                          className={`text-sm font-mono tracking-widest uppercase mb-2 ${textColor} flex flex-wrap items-center gap-2`}
                        >
                          {isFighterA && (
                            <span className="opacity-50">[{turn.intent}]</span>
                          )}
                          <span className="font-bold text-xl">
                            {speakerName}
                          </span>
                          {!isFighterA && (
                            <span className="opacity-50">[{turn.intent}]</span>
                          )}
                        </div>

                        {/* Text Body */}
                        <div
                          className={`text-xl leading-relaxed text-gray-200 p-3 md:p-8 bg-gray-900/80 backdrop-blur-sm border-t-4 shadow-2xl ${borderColor}`}
                        >
                          <ArgumentText
                            text={turn.text}
                            start={turn.punchlineStart}
                            color={isFighterA ? fighterA.color : fighterB.color}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* The Final Verdict Node */}
                {verdict && (
                  <div className="flex flex-col items-center w-full relative z-10 mt-10">
                    {/* The Judge's Node (Golden Dot) */}
                    <div className="absolute left-1/2 -top-8 -translate-x-1/2 w-8 h-8 rounded-full bg-black border-4 z-20 shadow-[0_0_20px_rgba(234,179,8,1)] flex items-center justify-center text-xs border-yellow-500">
                      ⚖️
                    </div>

                    {/* The Verdict Card */}
                    <div className="w-full max-w-4xl flex flex-col items-center bg-gray-900 border-4 border-yellow-500 p-3 md:p-10 shadow-[0_0_50px_rgba(234,179,8,0.2)]">
                      <h3 className="text-xl font-mono tracking-widest uppercase text-yellow-500 mb-6 flex items-center gap-4">
                        <span className="hidden md:block w-12 h-px bg-yellow-500/50"></span>
                        FINAL JUDGMENT
                        <span className="hidden md:block w-12 h-px bg-yellow-500/50"></span>
                      </h3>

                      <h2 className="text-4xl font-black text-white text-center mb-8 drop-shadow-lg">
                        WINNER:{" "}
                        <span className="text-yellow-500">{winnerName}</span>
                      </h2>

                      <p className="text-2xl text-center leading-relaxed text-gray-200 italic mb-10 border-b-2 border-yellow-500/20 pb-10">
                        "{verdict.punchline_reasoning}"
                      </p>

                      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                        <div
                          className={`p-6 border-l-4 ${verdict.winner_id === fighterAId ? "border-arena-green" : "border-arena-red"} bg-black/50`}
                        >
                          <h4 className="text-sm font-mono text-gray-400 uppercase mb-3">
                            CRITIQUE: {fighterA.name}
                          </h4>
                          <p className="text-lg text-gray-300 leading-relaxed">
                            {verdict.fighter_a_critique}
                          </p>
                        </div>
                        <div
                          className={`p-6 border-l-4 ${verdict.winner_id === fighterBId ? "border-arena-green" : "border-arena-red"} bg-black/50`}
                        >
                          <h4 className="text-sm font-mono text-gray-400 uppercase mb-3">
                            CRITIQUE: {fighterB.name}
                          </h4>
                          <p className="text-lg text-gray-300 leading-relaxed">
                            {verdict.fighter_b_critique}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
