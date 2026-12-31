import type { NetworkTurn } from "./debate";

export function hasLanded(turn: NetworkTurn, visibleLength: number) {
  return (
    turn.punchlineStart !== undefined && visibleLength > turn.punchlineStart
  );
}

// Derive the meter from playback so network buffering, pause and rerenders
// cannot award a hit twice or credit an unseen turn.
export function momentum(
  turns: NetworkTurn[],
  index: number,
  visibleLength: number,
  speaker: string,
) {
  let charge = 0;
  for (const [i, turn] of turns.entries()) {
    if (i > index) break;
    if (turn.speaker_id !== speaker) continue;
    const shown = i === index ? visibleLength : turn.text.length;
    if (turn.complete && shown >= turn.text.length) charge += 10;
    if (hasLanded(turn, shown)) charge += 35;
  }
  return Math.min(100, charge);
}
