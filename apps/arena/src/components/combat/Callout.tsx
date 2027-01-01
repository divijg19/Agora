import { useState } from "react";
import { usePlaybackDelay } from "../../hooks/usePlaybackDelay";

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
  const [expired, setExpired] = useState(false);
  usePlaybackDelay(!expired, paused, lifetimes[word], () => setExpired(true));
  if (expired) return null;
  return (
    <span className="arcade-word" data-word={word} aria-hidden="true">
      {word}
    </span>
  );
}
