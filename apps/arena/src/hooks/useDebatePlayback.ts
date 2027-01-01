import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { type NetworkTurn, nextCharacter, TURN_COUNT } from "../lib/debate";
import { usePlaybackDelay } from "./usePlaybackDelay";

export function useDebatePlayback(
  turns: NetworkTurn[],
  paused: boolean,
  auto: boolean,
) {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [following, setFollowing] = useState(true);
  const [settled, setSettled] = useState(false);
  const turn = turns[index];
  const text = turn?.text ?? "";
  const typing = length < text.length;
  const finished = Boolean(turn?.complete && !typing);
  const next = finished && index + 1 < turns.length;
  const last = finished && index === TURN_COUNT - 1;
  const onFollow = useCallback((value: boolean) => {
    if (!value) setSettled(false);
    setFollowing(value);
  }, []);
  usePlaybackDelay(last && following, paused, 1500, () => setSettled(true));

  const tick = useEffectEvent(() => {
    if (!paused && typing) setLength((n) => nextCharacter(text, n));
  });
  useEffect(() => {
    if (paused || !typing) return;
    const timer = setInterval(tick, 20);
    return () => clearInterval(timer);
  }, [typing, paused]);

  const advance = useCallback(() => {
    setFollowing(true);
    setLength(0);
    setIndex((i) => i + 1);
  }, []);
  usePlaybackDelay(next && auto && following, paused, 1500, advance);
  return {
    turn,
    index,
    following,
    onFollow,
    displayed: text.slice(0, length),
    advance: next && !auto && !paused ? advance : undefined,
    caughtUp: last && settled && following && !paused,
  };
}
