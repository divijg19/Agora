import { expect, test } from "bun:test";
import { momentum } from "../apps/arena/src/lib/momentum";

const turns = [
  "opening",
  "opening",
  "counter",
  "rebuttal",
  "closing",
  "closing",
].map((intent, index) => ({
  id: String(index),
  speaker_id: index % 2 ? "b" : "a",
  text: "Claim. Reply.",
  intent,
  punchlineStart: index === 2 || index >= 4 ? 7 : undefined,
  complete: true,
}));

test("prebuffered turns only earn charge as they become visible", () => {
  expect(momentum(turns, 0, 0, "a")).toBe(0);
  expect(momentum(turns, 0, 13, "a")).toBe(10);
  expect(momentum(turns, 2, 7, "a")).toBe(10);
  expect(momentum(turns, 2, 8, "a")).toBe(45);
  expect(momentum(turns, 2, 12, "a")).toBe(45);
  expect(momentum(turns, 2, 13, "a")).toBe(55);
  expect(momentum(turns, 2, 13, "b")).toBe(10);
  if (!turns[2]) throw new Error("Missing counter");
  expect(momentum([{ ...turns[2], complete: false }], 0, 13, "a")).toBe(35);
});
test("a marked first sentence earns its bonus on the first character", () => {
  if (!turns[5]) throw new Error("Missing closing");
  const closing = [...turns.slice(0, 5), { ...turns[5], punchlineStart: 0 }];
  expect(momentum(closing, 5, 0, "b")).toBe(20);
  expect(momentum(closing, 5, 1, "b")).toBe(55);
  expect(momentum(closing, 5, 13, "b")).toBe(65);
});

test("zero, one and two hits end on 30, 65 and 100 percent", () => {
  expect(
    momentum(
      turns.map((t) => ({ ...t, punchlineStart: undefined })),
      5,
      13,
      "a",
    ),
  ).toBe(30);
  expect(momentum(turns, 5, 13, "b")).toBe(65);
  expect(momentum(turns, 5, 13, "a")).toBe(100);
  expect(momentum([...turns, ...turns], 11, 13, "a")).toBe(100);
});
