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
  callout?: { kind: "counter" | "objection"; offset: number };
  punchlineStart?: number;
}

const intents = [
  "opening",
  "opening",
  "counter",
  "rebuttal",
  "closing",
  "closing",
];

export const TURN_COUNT = intents.length;

type Update =
  | { kind: "turn"; turn: NetworkTurn }
  | { kind: "judging" }
  | { kind: "result"; verdict: MatchVerdict }
  | { kind: "error"; message: string }
  | undefined;

function required(value: unknown): asserts value {
  if (!value) throw new Error("Invalid debate event");
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && !!value.trim();
}

// Offsets stay in UTF-16 units, but a tick reveals a complete code point.
export function nextCharacter(text: string, offset: number) {
  const point = text.codePointAt(offset);
  if (point === undefined || (point >= 0xd800 && point <= 0xdfff))
    return offset;
  return offset + (point > 0xffff ? 2 : 1);
}

function sentenceBoundary(text: string) {
  return !text || /[.!?…。！？]\s*$/u.test(text);
}

// One parser per EventSource. Only committed turns advance the sequence.
export function debateStream(fighterA: string, fighterB: string) {
  const fighters = [fighterA, fighterB];
  let completed = 0;
  let current: NetworkTurn | undefined;
  let judging = false;
  let closed = false;
  return (event: string, payload: unknown): Update => {
    required(
      !closed &&
        payload &&
        typeof payload === "object" &&
        !Array.isArray(payload),
    );
    const data = payload as Record<string, unknown>;
    if (event === "match_error") {
      closed = true;
      return {
        kind: "error",
        message: nonempty(data.message) ? data.message : "Match failed.",
      };
    }
    if (event === "match_result") {
      const {
        winner_id,
        fighter_a_critique,
        fighter_b_critique,
        punchline_reasoning,
      } = data;
      required(
        judging &&
          nonempty(winner_id) &&
          fighters.includes(winner_id) &&
          nonempty(fighter_a_critique) &&
          nonempty(fighter_b_critique) &&
          nonempty(punchline_reasoning),
      );
      closed = true;
      return {
        kind: "result",
        verdict: {
          winner_id,
          fighter_a_critique,
          fighter_b_critique,
          punchline_reasoning,
        },
      };
    }
    if (event === "callout_start") {
      if (
        current &&
        completed >= 1 &&
        !current.callout &&
        (data.kind === "counter" || data.kind === "objection") &&
        data.offset === current.text.length &&
        sentenceBoundary(current.text)
      ) {
        current = {
          ...current,
          callout: { kind: data.kind, offset: current.text.length },
        };
      }
      return;
    }
    if (event === "punchline_start") {
      // Optional presentation cue. Ignore stray, repeated or misaligned metadata.
      if (
        current &&
        completed >= 2 &&
        current.punchlineStart === undefined &&
        data.offset === current.text.length &&
        sentenceBoundary(current.text)
      ) {
        current = { ...current, punchlineStart: current.text.length };
      }
      return;
    }
    required(!judging);
    if (event === "judge_evaluating") {
      required(!current && completed === intents.length);
      judging = true;
      return { kind: "judging" };
    }
    if (event === "turn_start") {
      const speaker = completed % 2 ? fighterB : fighterA;
      const intent = intents[completed];
      required(
        !current &&
          intent &&
          data.speaker_id === speaker &&
          data.intent === intent,
      );
      current = {
        id: `turn-${completed + 1}`,
        speaker_id: speaker,
        intent,
        text: "",
        complete: false,
      };
      return;
    }
    required(current && typeof data.text === "string");
    if (event === "chunk") {
      current = {
        ...current,
        text: current.text ? current.text + data.text : data.text.trimStart(),
      };
      return { kind: "turn", turn: current };
    }
    required(
      event === "turn_end" &&
        nonempty(data.text) &&
        !/\p{Cs}/u.test(data.text) &&
        data.text === current.text.trimEnd(),
    );
    const turn = { ...current, text: data.text, complete: true };
    if (
      turn.punchlineStart !== undefined &&
      (turn.punchlineStart !== data.punchline_start ||
        !turn.text.slice(turn.punchlineStart).trim())
    ) {
      delete turn.punchlineStart;
    }
    const cue = data.callout;
    if (
      turn.callout &&
      (!cue ||
        typeof cue !== "object" ||
        !("kind" in cue) ||
        cue.kind !== turn.callout.kind ||
        !("offset" in cue) ||
        cue.offset !== turn.callout.offset ||
        !turn.text.slice(turn.callout.offset).trim())
    )
      delete turn.callout;
    completed++;
    current = undefined;
    return { kind: "turn", turn };
  };
}
