import { useEffect, useState } from "react";
import { engine } from "../lib/api";

import {
  debateStream,
  type MatchVerdict,
  type NetworkTurn,
} from "../lib/debate";

export type { MatchVerdict, NetworkTurn } from "../lib/debate";

export function useEngineStream(
  matchId: string,
  fighterA: string,
  fighterB: string,
) {
  const [turns, setTurns] = useState<NetworkTurn[]>([]);
  const [verdict, setVerdict] = useState<MatchVerdict | null>(null);
  const [error, setError] = useState("");
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    let source: EventSource;
    let timer: ReturnType<typeof setTimeout>;
    const accept = debateStream(fighterA, fighterB);
    let closed = false;
    let started = false;
    function close() {
      closed = true;
      clearTimeout(timer);
      source?.close();
    }
    function fail(message: string) {
      if (closed) return;
      close();
      setError(message);
    }
    function watch() {
      clearTimeout(timer);
      timer = setTimeout(() => fail("The engine stopped responding."), 75000);
    }
    // Defer opening until the mount survives StrictMode's setup/cleanup cycle.
    const open = setTimeout(() => {
      try {
        source = new EventSource(
          `${engine}/api/stream/${encodeURIComponent(matchId)}`,
        );
      } catch {
        fail("Could not open the debate stream.");
        return;
      }
      watch();
      source.onerror = () =>
        fail(
          started
            ? "The debate stream was interrupted."
            : "Could not open the debate stream.",
        );
      for (const event of [
        "turn_start",
        "callout_start",
        "punchline_start",
        "chunk",
        "turn_end",
        "judge_evaluating",
        "match_result",
        "match_error",
      ]) {
        source.addEventListener(event, (e) => {
          if (closed) return;
          watch();
          try {
            const update = accept(event, JSON.parse((e as MessageEvent).data));
            if (!update) return;
            if (update.kind === "error") return fail(update.message);
            if (update.kind === "judging") return setJudging(true);
            if (update.kind === "result") {
              close();
              setVerdict(update.verdict);
              return;
            }
            started = true;
            const { turn } = update;
            setTurns((prev) => [
              ...(prev.at(-1)?.id === turn.id ? prev.slice(0, -1) : prev),
              turn,
            ]);
          } catch {
            fail("The engine sent an invalid debate event.");
          }
        });
      }
    }, 0);
    return () => {
      clearTimeout(open);
      close();
    };
  }, [matchId, fighterA, fighterB]);
  return { turns, verdict, error, judging };
}
