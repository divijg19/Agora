import { useEffect, useEffectEvent, useRef } from "react";

// Pausing keeps the time left. Leaving the current playback state (e.g.
// scrolling back) discards the timer so the next reading interval is full.
export function usePlaybackDelay(
  enabled: boolean | number,
  paused: boolean,
  duration: number,
  callback: () => void,
) {
  const previous = useRef(enabled);
  const remaining = useRef(duration);
  const fire = useEffectEvent(callback);
  useEffect(() => {
    if (previous.current !== enabled) {
      remaining.current = duration;
      previous.current = enabled;
    }
    if (!enabled) return;
    if (paused) return;
    const start = performance.now();
    const timer = window.setTimeout(() => fire(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - start),
      );
    };
  }, [enabled, paused, duration]);
}
