import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const { arena, engine } = JSON.parse(
  await readFile("apps/engine/origins.json", "utf8"),
);
const roster = ["Economist", "Philosopher"].map((name) => ({
  name: `The ${name}`,
  id: name.toLowerCase(),
  color: "bg-blue-600",
  animations: {
    idle: `/sprites/${name}/${name}_Idle.gif`,
    pointing: `/sprites/${name}/${name}_Pointing.gif`,
  },
}));
function event(name, data) {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}
// Deliver the verdict immediately to catch playback racing past buffered text.
const stream =
  ["opening", "opening", "counter", "rebuttal", "closing", "closing"]
    .map((intent, i) => {
      const text = `Argument ${i + 1}.`;
      return (
        event("turn_start", { intent, speaker_id: roster[i % 2].id }) +
        event("chunk", { text }) +
        event("turn_end", { text })
      );
    })
    .join("") +
  event("judge_evaluating", {}) +
  event("match_result", {
    winner_id: "economist",
    fighter_a_critique: "Clear",
    fighter_b_critique: "Abstract",
    punchline_reasoning: "Evidence wins.",
  });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let offline = true,
    healthBlocked = true,
    starts = 0,
    streams = 0;
  await page.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin === arena)
      return route.fulfill({
        path: `apps/arena/dist${pathname === "/" ? "/index.html" : pathname}`,
      });
    if (origin !== engine) return route.abort();
    const headers = { "Access-Control-Allow-Origin": arena };
    if (pathname === "/api/match/roster")
      return offline
        ? route.abort()
        : route.fulfill({ headers, json: { roster } });
    if (pathname === "/")
      return healthBlocked
        ? route.abort()
        : route.fulfill({
            headers,
            json: { system: "agora_engine", status: "ok" },
          });
    if (pathname === "/api/match/start") {
      starts++;
      assert.deepEqual(route.request().postDataJSON(), {
        topic: "Cars?",
        fighter_a: "economist",
        fighter_b: "philosopher",
      });
      return route.fulfill({
        headers,
        json: { match_id: `fixture-${starts}` },
      });
    }
    if (pathname.startsWith("/api/stream/fixture-")) {
      streams++;
      return route.fulfill({
        headers,
        contentType: "text/event-stream",
        body:
          streams < 3
            ? stream.slice(0, stream.indexOf("event: turn_end")) +
              event("match_error", { message: "Provider busy" })
            : stream,
      });
    }
    return route.abort();
  });
  const button = (name) => page.getByRole("button", { name });
  await page.goto(arena);
  await button("RETRY").waitFor();
  offline = false;
  await button("RETRY").click();
  await button(/economist/i)
    .first()
    .click();
  await button(/philosopher/i)
    .last()
    .click();
  await page.getByRole("textbox").fill("Cars?");
  await button("ENTER ARENA").click();
  await page
    .getByText(
      "Could not reach the arena engine. Check your connection or browser extensions, then retry.",
    )
    .waitFor();
  assert.equal(starts, 0);
  healthBlocked = false;
  await button("RETRY").click();
  await button("RETURN TO SETUP").click();
  await button("ENTER ARENA").click();
  await button("RETRY MATCHUP").waitFor();
  healthBlocked = true;
  await button("RETRY MATCHUP").click();
  await page.getByText(/Could not reach/).waitFor();
  await page.getByText(/Argument 1/).waitFor();
  assert.equal(starts, 2);
  healthBlocked = false;
  await button("RETRY MATCHUP").click();
  await page.getByText("Argument 1.", { exact: true }).waitFor();
  await button("Pause debate").click();
  await button(/^RESUME$/i).click();
  await button("NEXT").click();
  await page.getByText("TURN 2", { exact: true }).waitFor();
  await button("Pause debate").click();
  await button("Auto").click();
  await button(/^RESUME$/i).click();
  await page.getByText("Argument 6.", { exact: true }).waitFor();
  await page.getByText(/cast your vote/i).waitFor();
  await button(/economist/i).click();
  await button(/review debate/i).click();
  assert.equal(await page.getByText(/^Argument \d\.$/).count(), 6);
  assert.deepEqual(
    { starts, streams, errors },
    { starts: 3, streams: 3, errors: [] },
  );
  console.log(
    "Arena: readiness retry, manual/auto playback, vote, six-turn transcript passed",
  );
} finally {
  await browser.close();
}
