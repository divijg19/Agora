import { useCallback, useEffect, useState } from "react";
import type { NetworkTurn } from "./useEngineStream";

export function useDebatePlayback(
  turns: NetworkTurn[],
  paused: boolean,
  auto: boolean,
) {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [settled, setSettled] = useState(false);
  const turn = turns[index];
  const text = turn?.text ?? "";
  const typing = length < text.length;
  const finished = Boolean(turn?.complete && !typing);
  const next = finished && index + 1 < turns.length && !paused;
  const last = finished && index === turns.length - 1 && !paused;

  useEffect(() => {
    if (!last) {
      setSettled(false);
      return;
    }
    const timer = setTimeout(() => setSettled(true), 1500);
    return () => clearTimeout(timer);
  }, [last]);

  useEffect(() => {
    if (paused || !typing) return;
    const timer = setInterval(() => setLength((n) => n + 1), 20);
    return () => clearInterval(timer);
  }, [typing, paused]);

  const advance = useCallback(() => {
    setLength(0);
    setIndex((i) => i + 1);
  }, []);
  useEffect(() => {
    if (!next || !auto) return;
    const timer = setTimeout(advance, 1500);
    return () => clearTimeout(timer);
  }, [auto, next, advance]);
  return {
    turn,
    index,
    displayed: text.slice(0, length),
    advance: next && !auto ? advance : undefined,
    caughtUp: last && settled,
  };
}
