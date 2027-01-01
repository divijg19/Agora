import { expect, test } from "bun:test";
import { parseRoster } from "../shared/fighter";

const sprite = "/sprites/Economist/Economist_Idle.gif";
const a = {
  id: "economist",
  name: "The Economist",
  tagline: "Data",
  voice: "Clinical",
  strategy: "Reason",
  weakness: "Pride",
  color: "bg-blue-600",
  animations: {
    idle: sprite,
    pointing: sprite,
    attack: sprite,
    stun: sprite,
    special: sprite,
  },
};
const b = { ...a, id: "philosopher", name: "The Philosopher" };

test("accept distinct fighters with full profiles", () => {
  expect(parseRoster({ roster: [a, b] })).toEqual([a, b]);
});
test("reject incomplete or ambiguous rosters before rendering or loading sprites", () => {
  for (const roster of [
    null,
    {},
    [],
    [a],
    [a, a],
    [a, null],
    [a, { ...b, color: "other" }],
    [a, { ...b, name: " " }],
    [a, { ...b, animations: {} }],
    [
      a,
      {
        ...b,
        animations: { ...b.animations, idle: "https://example.com/b.gif" },
      },
    ],
  ]) {
    expect(() => parseRoster({ roster })).toThrow("Roster unavailable");
  }
});
