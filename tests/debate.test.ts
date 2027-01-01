import { expect, test } from "bun:test";
import { debateStream, nextCharacter } from "../apps/arena/src/lib/debate";

const opening = { speaker_id: "a", intent: "opening" };
const verdict = {
  winner_id: "a",
  fighter_a_critique: "Clear",
  fighter_b_critique: "Vague",
  punchline_reasoning: "Specific evidence",
};
function play() {
  const accept = debateStream("a", "b");
  for (const [index, intent] of [
    "opening",
    "opening",
    "counter",
    "rebuttal",
    "closing",
    "closing",
  ].entries()) {
    accept("turn_start", { speaker_id: index % 2 ? "b" : "a", intent });
    accept("chunk", { text: " A point." });
    accept("turn_end", { text: "A point." });
  }
  return accept;
}
test("only one complete and valid verdict can close a six-turn match", () => {
  const accept = play();
  expect(() => accept("turn_start", opening)).toThrow();
  expect(() => accept("match_result", verdict)).toThrow();
  accept("judge_evaluating", {});
  expect(accept("punchline_start", { offset: 0 })).toBeUndefined();
  expect(() => accept("judge_evaluating", {})).toThrow();
  for (const field of Object.keys(verdict)) {
    expect(() =>
      accept("match_result", {
        ...verdict,
        [field]: field === "winner_id" ? "outsider" : "  ",
      }),
    ).toThrow();
  }
  expect(accept("match_result", verdict)).toEqual({ kind: "result", verdict });
  expect(() => accept("match_result", verdict)).toThrow();
});
test("reject out-of-order and inconsistent events without losing partial text", () => {
  const accept = debateStream("a", "b");
  expect(() => accept("chunk", { text: "bad" })).toThrow();
  expect(() => accept("turn_start", { ...opening, speaker_id: "b" })).toThrow();
  expect(() =>
    accept("turn_start", { ...opening, intent: "counter" }),
  ).toThrow();
  accept("turn_start", opening);
  expect(() => accept("turn_start", opening)).toThrow();
  expect(() => accept("turn_end", { text: " " })).toThrow();
  expect(accept("chunk", { text: "Words" })).toMatchObject({
    turn: { text: "Words" },
  });
  expect(() => accept("turn_end", { text: "Different" })).toThrow();
  accept("turn_end", { text: "Words" });
  expect(() => accept("turn_end", { text: "Words" })).toThrow();
  expect(() => accept("judge_evaluating", {})).toThrow();
  expect(() => accept("match_result", verdict)).toThrow();
  expect(accept("match_error", { message: "Busy" })).toEqual({
    kind: "error",
    message: "Busy",
  });
  expect(() => accept("turn_start", { ...opening, speaker_id: "b" })).toThrow();
});

test("only an aligned cue after the opening pair can mark a reply", () => {
  const accept = debateStream("a", "b");
  for (const speaker_id of ["a", "b"]) {
    accept("turn_start", { ...opening, speaker_id });
    accept("punchline_start", { offset: 0 });
    accept("chunk", { text: "Plain." });
    expect(
      accept("turn_end", { text: "Plain.", punchline_start: 0 }),
    ).not.toHaveProperty("turn.punchlineStart");
  }
  accept("turn_start", { speaker_id: "a", intent: "counter" });
  accept("chunk", { text: "🚗. " });
  accept("punchline_start", { offset: 3 });
  expect(accept("chunk", { text: "" })).not.toHaveProperty(
    "turn.punchlineStart",
  );
  accept("punchline_start", { offset: 4 });
  expect(accept("chunk", { text: "No " })).toMatchObject({
    turn: { punchlineStart: 4 },
  });
  accept("punchline_start", { offset: 7 });
  accept("chunk", { text: "sale." });
  expect(
    accept("turn_end", { text: "🚗. No sale.", punchline_start: 4 }),
  ).toMatchObject({ turn: { punchlineStart: 4 } });
});

test("only a marked reply triggers a speaker cue, independently of intent and hits", () => {
  const accept = debateStream("a", "b");
  const callout = { kind: "objection", offset: 0 } as const;
  for (const [i, intent] of [
    "opening",
    "opening",
    "counter",
    "rebuttal",
    "closing",
    "closing",
  ].entries()) {
    accept("turn_start", { speaker_id: i % 2 ? "b" : "a", intent });
    accept("callout_start", { kind: "other", offset: 0 });
    accept("callout_start", { kind: "counter", offset: 1 });
    if (i !== 2 && i !== 3) accept("callout_start", callout);
    accept("punchline_start", { offset: 0 });
    const text = "Answer!";
    const update = accept("chunk", { text });
    expect(update?.kind === "turn" && update.turn.callout).toEqual(
      [1, 4, 5].includes(i) ? callout : undefined,
    );
    const end = accept("turn_end", {
      text,
      callout: i === 5 ? null : callout,
      punchline_start: 0,
    });
    expect(end?.kind === "turn" && end.turn.callout).toEqual(
      [1, 4].includes(i) ? callout : undefined,
    );
  }
});

test("playback never splits a surrogate pair or advances past buffered text", () => {
  const text = "A🪙!";
  expect(nextCharacter(text, 0)).toBe(1);
  expect(nextCharacter(text.slice(0, 2), 1)).toBe(1);
  expect(nextCharacter(text, 1)).toBe(3);
  expect(nextCharacter(text, 3)).toBe(4);
  expect(nextCharacter(text, 4)).toBe(4);
});

test("reject incomplete Unicode before committing a turn", () => {
  for (const text of ["\ud83d", "\udc00"]) {
    expect(nextCharacter(text, 0)).toBe(0);
    const accept = debateStream("a", "b");
    accept("turn_start", opening);
    accept("chunk", { text });
    expect(() => accept("turn_end", { text: text.trim() })).toThrow();
  }
});
