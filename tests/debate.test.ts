import { expect, test } from "bun:test";
import { debateStream } from "../apps/arena/src/lib/debate";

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
