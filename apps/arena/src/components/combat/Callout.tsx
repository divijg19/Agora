import { useEffect, useRef, useState } from "react";

const lifetimes = {
  "COUNTER!": 1500,
  "OBJECTION!": 1500,
  "BAM!": 800,
  "POW!": 800,
  "MAX!": 1200,
};

export function Callout({
  word,
  paused,
}: {
  word: keyof typeof lifetimes;
  paused: boolean;
}) {
  const remaining = useRef(lifetimes[word]);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (paused || expired) return;
    const start = performance.now();
    const timer = window.setTimeout(() => setExpired(true), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [paused, expired]);
  if (expired) return null;
  return (
    <span className="arcade-word" data-word={word} aria-hidden="true">
      {word}
    </span>
  );
}
