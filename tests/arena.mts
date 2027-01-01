import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, type Page, webkit } from "playwright";
import {
  checkArtwork,
  checkLayout,
  checkMotion,
  checkPhone,
  checkRecovery,
  checkStage,
  setupSizes,
  watchReveal,
} from "./setup.mts";

declare global {
  interface Window {
    reveals: [string, number, number | string][][];
    words: string[];
    hits: [
      string | null | undefined,
      string | undefined,
      string | null | undefined,
      number[],
    ][];
    recoils: number;
    lunges: number;
    bursts: number;
  }
}

const { arena, engine }: { arena: string; engine: string } = JSON.parse(
  await readFile("apps/engine/origins.json", "utf8"),
);
const roster = ["Economist", "Philosopher", "Doomer", "Technologist"].map(
  (name) => ({
    name: `The ${name}`,
    id: name.toLowerCase(),
    color: "bg-blue-600",
    tagline: "A sample tagline",
    voice: "Direct",
    strategy: "Logic",
    weakness: "Overconfidence",
    animations: {
      attack: `/sprites/${name}/${name}_Pointing.gif`,
      special: `/sprites/${name}/${name}_Pointing.gif`,
      stun: `/sprites/${name}/${name}_Idle.gif`,
      idle: `/sprites/${name}/${name}_Idle.gif`,
      pointing: `/sprites/${name}/${name}_Pointing.gif`,
    },
  }),
);
function event(name: string, data: object) {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}
// Deliver the verdict immediately to catch playback racing past buffered text.
const opening = `Argument 1. ${"A long argument with multiple points. ".repeat(7).trim()}`;
const closing = opening.replace("Argument 1.", "Argument 6.");
const stream =
  ["opening", "opening", "counter", "rebuttal", "closing", "closing"]
    .map((intent, i) => {
      const text = i === 0 ? opening : i === 5 ? closing : `Argument ${i + 1}.`;
      const marked = [2, 4, 5].includes(i);
      // A one-sentence closing can land on its very first character.
      const intro = i === 5 ? "" : `${text} `;
      const line = i === 5 ? text : "That won't add up!";
      const start = event("turn_start", {
        intent,
        speaker_id: i % 2 ? "philosopher" : "economist",
      });
      const callout =
        i === 1
          ? { kind: "objection", offset: 0 }
          : i === 2 || i === 4
            ? { kind: "counter", offset: i === 2 ? intro.length : 0 }
            : undefined;
      const cue = callout ? event("callout_start", callout) : "";
      if (!marked)
        return (
          start +
          cue +
          event("chunk", { text }) +
          event("turn_end", { text, callout })
        );
      return (
        start +
        (i === 4 ? cue : "") +
        (intro ? event("chunk", { text: intro }) : "") +
        (i === 2 ? cue : "") +
        event("punchline_start", { offset: intro.length }) +
        event("chunk", { text: line }) +
        event("turn_end", {
          text: intro + line,
          callout,
          punchline_start: intro.length,
        })
      );
    })
    .join("") +
  event("judge_evaluating", {}) +
  event("match_result", {
    // Deliberately award the verdict to the fighter with less momentum.
    winner_id: "philosopher",
    fighter_a_critique: "Missing context",
    fighter_b_critique: "Clear",
    punchline_reasoning: "The philosopher addressed both sides.",
  });

async function checkCombat(page: Page) {
  await checkStage(page);
  const errors = await page.evaluate(() => {
    const problems = [];
    const board = document
      .querySelector(".combat .arena-board")
      ?.getBoundingClientRect();
    if (!board) throw new Error("Missing arena board");
    const ground = board.top + 0.76 * board.height;
    for (const anchor of document.querySelectorAll(".fighter-anchor")) {
      if (Math.abs(anchor.getBoundingClientRect().top - ground) > 2)
        problems.push("floating fighter");
    }
    // Exercise the widest word at its peak and at the top of its flight,
    // even when the real cue has expired before the last viewport change.
    for (const slot of document.querySelectorAll(".callout-slot")) {
      const probe = document.createElement("span");
      probe.className = "arcade-word";
      probe.dataset.word = "OBJECTION!";
      probe.textContent = "OBJECTION!";
      probe.style.animation = "none";
      slot.append(probe);
      for (const [scale, rise] of [
        [1.5, 0],
        [1.2, 75],
        [1, 80],
      ]) {
        probe.style.scale = String(scale);
        probe.style.translate = `0 calc(-${rise} * var(--travel))`;
        const bounds = probe.getBoundingClientRect();
        const lane = slot.getBoundingClientRect();
        if (
          bounds.left < lane.left ||
          bounds.right > lane.right ||
          bounds.top < 0
        )
          problems.push("clipped callout");
        for (const panel of document.querySelectorAll(
          ".match-dialogue,.fighter-hud",
        )) {
          const box = panel.getBoundingClientRect();
          if (
            bounds.top < box.bottom &&
            bounds.bottom > box.top &&
            bounds.right > box.left &&
            bounds.left < box.right
          )
            problems.push(`callout under ${panel.className}`);
        }
      }
      probe.remove();
    }
    const nodes = [
      ...document.querySelectorAll(
        ".match-dialogue,.fighter-hud,.match-topic,.callout-slot .arcade-word,main button",
      ),
    ];
    for (const [index, node] of nodes.entries()) {
      const a = node.getBoundingClientRect();
      if (
        a.left < -1 ||
        a.top < -1 ||
        a.right > innerWidth + 1 ||
        a.bottom > innerHeight + 1
      )
        problems.push(node.className);
      for (const other of nodes.slice(index + 1)) {
        const b = other.getBoundingClientRect();
        if (
          a.left < b.right &&
          a.right > b.left &&
          a.top < b.bottom &&
          a.bottom > b.top
        )
          problems.push([node.className, other.className]);
      }
    }
    if ((document.querySelector(".dialogue-text")?.clientHeight ?? 0) < 24)
      problems.push("collapsed argument");
    return problems;
  });
  assert.deepEqual(errors, [], JSON.stringify([page.viewportSize(), errors]));
}

const topic = `Why ${"very-long-topic".repeat(9)}?`;
const sizes: [number, number][] = [
  [280, 568],
  [320, 480],
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [412, 915],
  [568, 320],
  [667, 375],
  [844, 390],
  [768, 1024],
  [820, 1180],
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
const combatSizes: [number, number][] = [...sizes, [768, 501], [1023, 700]];
for (const engineType of [webkit, chromium]) {
  const browser = await engineType.launch();
  try {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      hasTouch: engineType === webkit,
      isMobile: engineType === webkit,
      viewport: { width: 320, height: 568 },
    });
    const errors: string[] = [];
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
          topic: topic,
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
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name });
    async function layouts(view: string, selector: string) {
      console.log(engineType.name(), view);
      for (const [width, height] of view === "setup"
        ? [...sizes, ...setupSizes]
        : sizes) {
        await page.setViewportSize({ width, height });
        await page.evaluate(
          (large) => {
            document.documentElement.style.fontSize = large ? "125%" : "";
          },
          width === 320 || width === 667,
        );
        if (view === "setup") {
          const phone = width < 768 || (width <= 1024 && height <= 500);
          await page.locator(`.setup[data-phone="${phone}"]`).waitFor();
          await checkStage(page);
          await checkLayout(page);
        }
        const issues = await page.evaluate((selector) => {
          const errors = [];
          const nodes = document.querySelectorAll(selector);
          if (!nodes.length) errors.push("missing controls");
          for (const node of nodes) {
            const box = node.getBoundingClientRect();
            if (
              box.left < -1 ||
              box.right > innerWidth + 1 ||
              !box.width ||
              !box.height
            )
              errors.push([node.outerHTML.slice(0, 85), box.toJSON()]);
            if (node.closest("dialog, .setup, [role=alert]")) {
              node.scrollIntoView({ block: "nearest" });
            }
            const r = node.getBoundingClientRect();
            if (
              node.matches("button,input,.match-dialogue,.stage-fighter") &&
              (r.top < -1 || r.bottom > innerHeight + 1)
            )
              errors.push([node.textContent, r.toJSON()]);
            if (node.matches("button") && r.height < 43)
              errors.push(`touch target ${node.textContent}`);
          }
          if (
            document.documentElement.scrollWidth > innerWidth ||
            document.documentElement.scrollHeight > innerHeight
          )
            errors.push("page overflow");
          return errors;
        }, selector);
        assert.deepEqual(
          issues,
          [],
          [engineType.name(), view, width, height, JSON.stringify(issues)].join(
            " ",
          ),
        );
        if (process.env.ARENA_SHOTS && [280, 390, 568, 1280].includes(width))
          await page.screenshot({ path: `/tmp/${view}${width}.png` });
      }
      await page.setViewportSize({ width: 360, height: 640 });
    }
    await checkRecovery(browser, arena, engine, roster);
    await page.goto(arena);
    await button("RETRY").waitFor();
    await layouts("loading", "button");
    offline = false;
    await watchReveal(page);
    await button("RETRY").click();
    await checkArtwork(page);
    const layers = await page.locator(".arena-board canvas").elementHandles();
    assert.equal(layers.length, 3);
    await checkMotion(page);
    assert.equal(await page.locator('.duelist[data-lit="false"]').count(), 2);
    await checkPhone(page);
    await page.getByRole("textbox").fill(topic);
    await layouts("setup", "button,input");
    await button("Open debate mode").click();
    await layouts("settings", "dialog button");
    await button("Auto").click();
    assert.equal(await button("Auto").getAttribute("aria-pressed"), "true");
    await button("Manual").click();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await button("ENTER ARENA").click();
    await page
      .getByText(
        "Could not reach the arena engine. Check your connection or browser extensions, then retry.",
      )
      .waitFor();
    assert.equal(starts, 0);
    assert.equal(await page.evaluate(() => window.reveals.length), 1);
    await page.emulateMedia({ reducedMotion: "reduce" });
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
    await layouts("error", "button");
    healthBlocked = false;
    await button("RETRY MATCHUP").click();
    await page.locator(".combat .arena-board[data-ready]").waitFor();
    const scene = await page.locator(".combat .arena-board").elementHandle();
    for (const layer of layers) {
      assert.ok(
        await layer.evaluate(
          (node) =>
            node instanceof HTMLCanvasElement &&
            node.matches(".combat .arena-board canvas"),
        ),
      );
    }
    await page.setViewportSize({ width: 320, height: 480 });
    const reader = page.locator(".dialogue-text");
    const jump = button("Jump to latest");
    const scrollBack = async () => {
      await page.waitForFunction(() => {
        const el = document.querySelector(".dialogue-text");
        return el && el.scrollHeight - el.clientHeight > 16;
      });
      await reader.evaluate((el) => {
        el.scrollTop = 0;
      });
      await jump.waitFor();
    };
    await scrollBack();
    const initialText = await reader.textContent();
    await page.getByText(opening, { exact: true }).waitFor();
    assert.ok(initialText && initialText.length < opening.length);
    assert.equal(await reader.evaluate((el) => el.scrollTop), 0);
    await button("Pause debate").click();
    await button("Auto").click();
    await button(/^RESUME$/i).click();
    await page.waitForTimeout(1650);
    assert.ok(await page.getByText("TURN 1", { exact: true }).isVisible());
    await page.setViewportSize({ width: 568, height: 320 });
    await checkCombat(page);
    assert.equal(await reader.evaluate((el) => el.scrollTop), 0);
    await button("Pause debate").click();
    await button("Manual").click();
    await button(/^RESUME$/i).click();
    await jump.focus();
    await page.keyboard.press("Enter");
    await jump.waitFor({ state: "detached" });
    assert.ok(
      await reader.evaluate(
        (el) =>
          document.activeElement === el &&
          el.scrollTop + el.clientHeight >= el.scrollHeight - 2,
      ),
    );
    for (const [width, height] of combatSizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "125%";
      });
      await checkCombat(page);
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
    });
    await button("Pause debate").focus();
    await button("Pause debate").click();
    await layouts("pause", "dialog button");
    await page.keyboard.press("Escape");
    await button("NEXT").waitFor();
    assert.equal(
      await button("Pause debate").evaluate(
        (el) => el === document.activeElement,
      ),
      true,
    );
    await layouts(
      "combat",
      "button,.match-dialogue,.stage-fighter,.fighter-hud",
    );
    await page.setViewportSize({ width: 568, height: 320 });
    const argument = page.getByRole("region", { name: "Argument" });
    assert.ok(
      await argument.evaluate(
        (el) => el.scrollHeight > el.clientHeight && el.clientHeight > 36,
      ),
    );
    if (engineType === chromium)
      await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => {
      const root = document.querySelector("main");
      if (!root) throw new Error("Missing combat root");
      window.words = [];
      new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes)
            if (
              node instanceof Element &&
              node.isConnected &&
              node.matches(".arcade-word")
            )
              window.words.push(node.textContent ?? "");
      }).observe(root, {
        childList: true,
        subtree: true,
      });
      window.hits = [];
      window.lunges = 0;
      window.recoils = 0;
      window.bursts = 0;
      document.addEventListener("animationstart", (event) => {
        if (event.animationName === "pixel-burst") window.bursts++;
        if (event.animationName === "point-lunge") window.lunges++;
        if (event.animationName === "recoil") window.recoils++;
      });
      new MutationObserver((records) => {
        for (const { target } of records) {
          if (
            target instanceof Element &&
            target.matches(".stage-fighter.hit")
          ) {
            window.hits.push([
              document.querySelector(".match-topic p")?.textContent,
              document.querySelector(".match-dialogue mark")?.textContent?.[0],
              target.querySelector("img")?.alt ??
                target.querySelector("canvas")?.getAttribute("aria-label"),
              Array.from(
                document.querySelectorAll("meter"),
                (node) => node.value,
              ),
            ]);
          }
        }
      }).observe(root, {
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    });
    const meters = () =>
      page
        .locator("meter")
        .evaluateAll((nodes) =>
          nodes.map((node) =>
            node instanceof HTMLMeterElement ? node.value : null,
          ),
        );
    assert.deepEqual(await meters(), [10, 0]);
    await button("NEXT").click();
    await page.getByText("TURN 2", { exact: true }).waitFor();
    assert.equal(await page.locator(".combat").getAttribute("data-pan"), "2");
    await button("NEXT").click();
    // Pause in the same frame as the impact. Multiple automation round trips
    // can outlast the 800 ms word on busy WebKit runners.
    await page.waitForFunction(() => {
      if (!document.querySelector('[data-word="BAM!"]')) return false;
      const pause = document.querySelector<HTMLButtonElement>(
        'button[aria-label="Pause debate"]',
      );
      if (!pause) throw new Error("Missing pause control");
      pause.click();
      return true;
    });
    await button(/^RESUME$/i).waitFor();
    await page.locator(".match-dialogue mark").waitFor();
    await page.getByText("COUNTER!", { exact: true }).waitFor();
    const hitWord = page.getByText("BAM!", { exact: true });
    await hitWord.waitFor();
    const pausedLine = await reader.textContent();
    await page.waitForTimeout(900);
    assert.equal(await hitWord.count(), 1);
    assert.equal(await reader.textContent(), pausedLine);
    await button(/^RESUME$/i).click();
    await checkCombat(page);
    for (const [width, height] of combatSizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "125%";
      });
      await checkCombat(page);
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
    });
    await button("Pause debate").focus();
    await button("Pause debate").click();
    await button("Auto").click();
    await button(/^RESUME$/i).click();
    await page.getByText("TURN 6", { exact: true }).waitFor();
    await page.setViewportSize({ width: 320, height: 480 });
    await scrollBack();
    await page.getByText(closing, { exact: true }).waitFor();
    await page.waitForTimeout(1650);
    assert.ok(await jump.isVisible());
    assert.equal(await page.getByRole("dialog").count(), 0);
    await reader.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await jump.waitFor({ state: "detached" });
    await page.getByText(/cast your vote/i).waitFor();
    assert.equal(await scene.evaluate((node) => node.isConnected), true);
    assert.equal(await page.locator(".combat").getAttribute("data-pan"), null);
    assert.deepEqual(await page.evaluate(() => window.hits), [
      ["TURN 3", "T", "The Philosopher idle", [45, 10]],
      ["TURN 5", "T", "The Philosopher idle", [90, 20]],
      ["TURN 6", "A", "The Economist idle", [100, 55]],
    ]);
    assert.deepEqual(await page.evaluate(() => window.words), [
      "OBJECTION!",
      "COUNTER!",
      "BAM!",
      "COUNTER!",
      "POW!",
      "MAX!",
      "POW!",
    ]);
    const effects = engineType === chromium ? 3 : 0;
    assert.deepEqual(
      await page.evaluate(() => [window.recoils, window.bursts, window.lunges]),
      [effects, effects, effects],
    );
    assert.deepEqual(await meters(), [100, 65]);
    await layouts("vote", "dialog button");
    await button(/economist/i).click();
    assert.equal(
      await page.locator(".verdict-panel > div").evaluate((el) => el.scrollTop),
      0,
    );
    await page
      .getByRole("heading", { name: /Winner: The Philosopher/i })
      .waitFor();
    await layouts("verdict", "dialog button");
    await button(/review debate/i).click();
    await layouts("transcript", "dialog button,dialog h2");
    assert.equal(await page.locator("dialog mark").count(), 3);
    assert.equal(await page.getByText(/^Argument \d\./).count(), 6);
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
}
