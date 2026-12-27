import { useEffect, useState } from "react";
import { engine } from "../lib/api";

export interface MatchVerdict {
  winner_id: string;
  fighter_a_critique: string;
  fighter_b_critique: string;
  punchline_reasoning: string;
}

export interface NetworkTurn {
  id: string;
  speaker_id: string;
  text: string;
  intent: string;
  complete: boolean;
}

export function useEngineStream(matchId: string) {
  const [turns, setTurns] = useState<NetworkTurn[]>([]);
  const [verdict, setVerdict] = useState<MatchVerdict | null>(null);
  const [error, setError] = useState("");
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    let source: EventSource;
    let timer: ReturnType<typeof setTimeout>;
    let current: NetworkTurn | undefined;
    let count = 0;
    function close() {
      clearTimeout(timer);
      source?.close();
    }
    function fail(message: string) {
      close();
      setError(message);
    }
    function watch() {
      clearTimeout(timer);
      timer = setTimeout(() => fail("The engine stopped responding."), 75000);
    }
    // Defer opening until the mount survives StrictMode's setup/cleanup cycle.
    const open = setTimeout(() => {
      source = new EventSource(`${engine}/api/stream/${matchId}`);
      watch();
      source.onerror = () =>
        fail(
          count
            ? "The debate stream was interrupted."
            : "Could not open the debate stream.",
        );
      for (const event of [
        "turn_start",
        "chunk",
        "turn_end",
        "judge_evaluating",
        "match_result",
        "match_error",
      ]) {
        source.addEventListener(event, (e) => {
          watch();
          try {
            const data = JSON.parse((e as MessageEvent).data);
            if (event === "match_error")
              return fail(data.message || "Match failed.");
            if (event === "match_result") {
              if (!data.winner_id || !count || !current?.complete)
                throw new Error();
              close();
              setVerdict(data);
              return;
            }
            if (event === "judge_evaluating") return setJudging(true);
            if (event === "turn_start") {
              if (!data.speaker_id || (current && !current.complete))
                throw new Error();
              current = {
                id: `turn-${++count}`,
                speaker_id: data.speaker_id,
                intent: data.intent,
                text: "",
                complete: false,
              };
              return;
            }
            if (!current || current.complete || typeof data.text !== "string")
              throw new Error();
            const complete = event === "turn_end";
            const turn: NetworkTurn = {
              ...current,
              complete,
              text: complete ? data.text : current.text + data.text,
            };
            if (complete && !turn.text.trim()) throw new Error();
            current = turn;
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
  }, [matchId]);
  return { turns, verdict, error, judging };
}
