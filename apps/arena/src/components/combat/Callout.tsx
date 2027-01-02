import { memo, useState } from "react";
import { usePlaybackDelay } from "../../hooks/usePlaybackDelay";
import "./callouts.css";

const effects = {
  "COUNTER!": { variant: "speech", duration: 1500 },
  "OBJECTION!": { variant: "speech", duration: 1500 },
  "BAM!": { variant: "impact", duration: 800 },
  "POW!": { variant: "impact", duration: 950 },
  "MAX!": { variant: "charge", duration: 1200 },
};

export const Callout = memo(function Callout({
  word,
  paused,
}: {
  word: keyof typeof effects;
  paused: boolean;
}) {
  const { variant, duration } = effects[word];
  const [expired, setExpired] = useState(false);
  usePlaybackDelay(!expired, paused, duration, () => setExpired(true));
  if (expired) return null;
  return (
    <span
      className={`arcade-word ${variant}`}
      data-word={word}
      aria-hidden="true"
      style={{ animationDuration: `${duration}ms` }}
    >
      {word}
    </span>
  );
});
