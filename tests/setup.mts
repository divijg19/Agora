import assert from "node:assert/strict";
import type { Browser, Page, Route } from "playwright";

export const setupSizes: [number, number][] = [
  [932, 430],
  [1024, 768],
  [2560, 1080],
  [3440, 1440],
  [767, 900],
  [768, 900],
  [1024, 500],
  [1024, 501],
];

// Compare the unshaded, stationary layers at their native resolution.
export async function checkArtwork(page: Page) {
  await page.locator(".arena-board[data-ready]").waitFor();
  const difference = await page.evaluate(async () => {
    const full = new Image();
    full.src = "/arena/Arena_Full.png";
    await full.decode();
    const board = document.createElement("canvas");
    board.width = full.width;
    board.height = full.height;
    const ctx = board.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2D canvas unavailable");
    ctx.drawImage(full, 0, 0);
    const pixels = () => ctx.getImageData(0, 0, full.width, full.height).data;
    const reference = pixels();
    ctx.clearRect(0, 0, full.width, full.height);
    for (const layer of document.querySelectorAll<HTMLCanvasElement>(
      ".arena-board canvas",
    )) {
      ctx.drawImage(
        layer,
        (full.width - layer.width) / 2,
        Math.round((parseFloat(layer.style.top) * full.height) / 100),
      );
    }
    const actual = pixels();
    // Both directions of travel can expose holes behind skyline details.
    for (const direction of [-1, 1]) {
      ctx.clearRect(0, 0, board.width, board.height);
      for (const [i, layer] of [
        ...document.querySelectorAll<HTMLCanvasElement>(".arena-board canvas"),
      ].entries()) {
        ctx.drawImage(
          layer,
          (full.width - layer.width) / 2 + direction * ([13, 32, 64][i] ?? 0),
          Math.round((parseFloat(layer.style.top) * full.height) / 100),
        );
      }
      const shifted = pixels();
      for (let i = 0; i < shifted.length; i += 4) {
        if (
          shifted[i + 3] !== 255 ||
          Math.min(shifted[i] ?? 0, shifted[i + 1] ?? 0, shifted[i + 2] ?? 0) >
            225
        )
          throw new Error(
            `Unpainted pixel at ${(i / 4) % full.width}, ${Math.floor(i / 4 / full.width)}`,
          );
      }
    }
    let changed = 0;
    for (let i = 0; i < actual.length; i += 4) {
      if (
        actual[i + 3] !== 255 ||
        Math.max(
          ...[0, 1, 2].map((k) =>
            Math.abs((reference[i + k] ?? 0) - (actual[i + k] ?? 0)),
          ),
        ) > 5
      )
        changed++;
    }
    return changed / (full.width * full.height);
  });
  console.log("Stage pixel difference", difference);
  assert.ok(difference < 0.01);
}

export async function checkStage(page: Page) {
  const issue = await page.evaluate(() => {
    const stage = document
      .querySelector(".arena-scenery")
      ?.getBoundingClientRect();
    if (!stage) return true;
    const layers = [
      ...document.querySelectorAll<HTMLCanvasElement>(".arena-board canvas"),
    ].map((n) => n.getBoundingClientRect());
    return (
      layers.length !== 3 ||
      !layers[0] ||
      !layers[1] ||
      !layers[2] ||
      layers.some(
        (r) => r.left > stage.left + 1 || r.right < stage.right - 1,
      ) ||
      layers[0].top > stage.top + 1 ||
      layers[2].bottom < stage.bottom - 1 ||
      layers[0].bottom < layers[1].top ||
      layers[1].bottom < layers[2].top
    );
  });
  assert.equal(issue, false, "Arena must cover the entire stage");
}

export async function checkLayout(page: Page) {
  const issues = await page.evaluate(() => {
    const errors = [];
    const find = (selector: string) => {
      const node = document.querySelector(selector);
      if (!node) throw new Error(selector);
      return node;
    };
    const rect = (selector: string) => find(selector).getBoundingClientRect();
    const launch = rect(".duel-launch button");
    if (launch.bottom > innerHeight + 1 || launch.top < 0)
      errors.push("launch clipped");
    if (document.querySelector(".phone-stage")) {
      const slots = rect(".phone-slots");
      const roster = rect(".phone-roster");
      const gear = rect(".duel-header button");
      if (
        innerWidth > innerHeight
          ? slots.right > roster.left || gear.right > roster.left
          : slots.bottom > roster.top || gear.bottom > slots.top
      )
        errors.push("overlapping phone controls");
      if (
        document.querySelectorAll(".duel-choice").length !== 4 ||
        document.querySelectorAll(".duel-choice:disabled").length !== 1 ||
        document.querySelectorAll(".duel-choice b").length !== 2
      )
        errors.push("phone ownership lost");
      for (const text of document.querySelectorAll(
        ".duel-identity, .duel-choice > span:last-of-type",
      ))
        if (text.scrollWidth > text.clientWidth + 1)
          errors.push("clipped name");
    } else {
      const vs = rect(".duel-vs");
      if (
        !vs.width ||
        Math.abs(vs.x + vs.width / 2 - innerWidth / 2) > 1 ||
        vs.height > parseFloat(getComputedStyle(find(".duel-vs")).fontSize) + 1
      )
        errors.push("VS wrapped or off center");
      const rosters = rect(".duel-rosters");
      for (const fighter of document.querySelectorAll<HTMLElement>(
        ".duelist",
      )) {
        const box = fighter.getBoundingClientRect();
        if (
          fighter.dataset.lit !== "true" ||
          !box.height ||
          (box.x > rosters.left && box.x < rosters.right)
        )
          errors.push("fighter missing or under roster");
      }
      if (innerWidth >= 1024 && innerHeight >= 600) {
        for (const list of document.querySelectorAll(".duel-list"))
          if (list.scrollHeight > list.clientHeight + 1)
            errors.push("hidden desktop fighters");
      }
    }
    return errors;
  });
  assert.deepEqual(issues, [], JSON.stringify([page.viewportSize(), issues]));
}

export async function checkPhone(page: Page) {
  const slots = page.locator(".phone-slots button");
  const tiles = page.locator(".phone-roster button");
  const pick = async (side: number, index: number) => {
    await slots.nth(side).click();
    await tiles.nth(index).click();
    assert.equal(
      await slots.nth(side).locator(".duel-identity").textContent(),
      await tiles.nth(index).locator("span").nth(1).textContent(),
    );
  };
  assert.equal(await slots.first().getAttribute("aria-pressed"), "true");
  await tiles.first().click();
  assert.equal(await slots.last().getAttribute("aria-pressed"), "true");
  assert.ok(await tiles.first().isDisabled());
  await page.getByRole("button", { name: "Randomize topic" }).click();
  const input = page.getByRole("textbox");
  await input.focus();
  await page.evaluate(() => {
    if (!visualViewport) throw new Error("Missing visual viewport");
    Object.defineProperty(visualViewport, "height", {
      configurable: true,
      value: 215,
    });
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await page.locator('[data-keyboard="true"]').waitFor();
  const launch = await page.locator(".duel-launch button").boundingBox();
  assert.ok(
    launch &&
      launch.y + launch.height <= 215 &&
      ((await input.boundingBox())?.y ?? -1) >= 0,
  );
  await page.evaluate(() => {
    if (!visualViewport) throw new Error("Missing visual viewport");
    Reflect.deleteProperty(visualViewport, "height");
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await page.keyboard.press("Enter");
  await slots.first().waitFor();
  const topic = await input.inputValue();
  assert.ok(topic.length >= 5);
  await page.setViewportSize({ width: 667, height: 375 });
  assert.equal(await slots.last().getAttribute("aria-pressed"), "true");
  await tiles.nth(1).click();
  await page.setViewportSize({ width: 280, height: 568 });
  // Exercise every ordered pairing, freeing the other slot before a swap.
  for (let a = 3; a >= 0; a--) {
    for (let b = 3; b >= 0; b--) {
      if (a === b) continue;
      await slots.first().click();
      if (await tiles.nth(a).isDisabled()) {
        const free = page
          .locator(".duel-choice:enabled[aria-pressed=false]")
          .first();
        const index = await free.evaluate((el) =>
          [...(el.parentElement?.children ?? [])].indexOf(el),
        );
        await pick(1, index);
      }
      await pick(0, a);
      await pick(1, b);
      assert.ok(await tiles.nth(a).isDisabled());
      assert.ok(await page.locator(".duel-launch button").isEnabled());
      assert.equal(await input.inputValue(), topic);
      await checkLayout(page);
    }
  }
}

export async function watchReveal(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    window.reveals = [];
    const seen = new WeakSet();
    const observer = new MutationObserver(() => {
      const stage = document.querySelector(".setup");
      if (!stage || seen.has(stage)) return;
      seen.add(stage);
      const reveal = stage
        .getAnimations({ subtree: true })
        .map((animation): [string, number, number | string] => {
          if (
            !(animation.effect instanceof KeyframeEffect) ||
            !(animation.effect.target instanceof HTMLElement)
          )
            throw new Error("Missing animated element");
          const { delay, duration } = animation.effect.getTiming();
          if (typeof delay !== "number" || typeof duration !== "number")
            throw new Error("Missing reveal timing");
          return [
            animation.effect.target.dataset.layer ?? "players",
            delay,
            duration,
          ];
        });
      if (reveal.length) window.reveals.push(reveal);
    });
    const root = document.querySelector("main");
    if (!root) throw new Error("Missing setup root");
    observer.observe(root, { childList: true });
  });
}

export async function checkMotion(page: Page) {
  const reveals = await page.evaluate(() => window.reveals);
  assert.deepEqual(reveals, [
    [
      ["sky", 0, 450],
      ["crowd", 100, 450],
      ["floor", 200, 400],
      ...Array(4).fill(["players", 300, 350]),
    ],
  ]);
  const position = async (direction: number) => {
    await page.waitForFunction(
      (direction) => {
        const offsets = [
          ...document.querySelectorAll<HTMLCanvasElement>(
            ".arena-board canvas",
          ),
        ].map((layer) => new DOMMatrix(getComputedStyle(layer).transform).m41);
        return offsets.every(
          (actual, i) =>
            Math.abs(
              actual -
                direction * innerWidth * ([0.005, 0.0125, 0.025][i] ?? 0),
            ) < 0.25,
        );
      },
      direction,
      { timeout: 4000 },
    );
    await checkStage(page);
  };
  const slots = page.locator(".phone-slots button");
  const launch = page.locator(".duel-launch button");
  const initial = await launch.boundingBox();
  await slots.last().click();
  await position(-1);
  assert.deepEqual(await launch.boundingBox(), initial);
  await slots.first().click();
  await position(1);
  await position(0);
  await page.setViewportSize({ width: 2560, height: 1080 });
  const choices = page.locator(".duel-choice");
  await page.locator(".duel-rosters").waitFor();
  await page.getByRole("button", { name: "Randomize topic" }).focus();
  await page.keyboard.press("Tab");
  assert.ok(
    await choices.first().evaluate((el) => el.matches(":focus-visible")),
  );
  await position(1);
  await choices.last().hover();
  await position(-1);
  await page.mouse.move(0, 0);
  await position(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await choices.first().hover();
  await position(0);
  assert.equal(await page.locator(".duelist canvas").count(), 2);
  await page.mouse.move(0, 0);
  await page.setViewportSize({ width: 360, height: 640 });
  await slots.first().waitFor();
  assert.equal(await page.locator(".phone-roster canvas").count(), 4);
  assert.equal(
    await page.evaluate(
      () =>
        document.querySelector(".setup")?.getAnimations({ subtree: true })
          .length,
    ),
    0,
  );
}

export async function checkRecovery(
  browser: Browser,
  arena: string,
  engine: string,
  roster: { name: string; animations: { pointing: string } }[],
) {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 360, height: 640 },
  });
  let broken = false;
  let starts = 0;
  const stalled = new Set(["/arena/Sky.png", "/arena/Arena_Full.png"]);
  const hanging: Route[] = [];
  const release = async () => {
    stalled.clear();
    for (const route of hanging.splice(0)) await route.abort();
  };
  const headers = { "Access-Control-Allow-Origin": arena };
  await page.clock.install();
  await page.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (stalled.has(pathname)) {
      hanging.push(route);
      return;
    }
    if (broken && pathname === "/arena/Sky.png")
      return route.fulfill({ contentType: "image/png", body: "invalid image" });
    if (origin === arena)
      return route.fulfill({
        path: `apps/arena/dist${pathname === "/" ? "/index.html" : pathname}`,
      });
    if (origin !== engine) return route.abort();
    if (pathname === "/api/match/roster")
      return route.fulfill({ headers, json: { roster } });
    if (pathname === "/")
      return route.fulfill({ headers, json: { system: "agora_engine" } });
    if (pathname === "/api/match/start") starts++;
    return route.abort();
  });
  const retry = page.getByRole("button", { name: "RETRY" });
  try {
    const sky = page.waitForRequest("**/Sky.png");
    await page.goto(arena, { waitUntil: "domcontentloaded" });
    await sky;
    const full = page.waitForRequest("**/Arena_Full.png");
    await page.clock.fastForward(31000);
    await full;
    await page.clock.fastForward(31000);
    await retry.waitFor();
    await release();
    broken = true;
    await retry.click();
    await page.locator(".arena-board").waitFor();
    assert.equal(
      await page.locator(".arena-board").getAttribute("data-ready"),
      null,
    );
    assert.match(
      await page
        .locator(".arena-board")
        .evaluate((el) => getComputedStyle(el).backgroundImage),
      /Arena_Full/,
    );
    const choices = page.locator(".duel-choice");
    await choices.first().click();
    await choices.nth(1).click();
    await page.getByRole("textbox").fill("Preserve the setup");
    assert.ok(roster[0]);
    stalled.add(roster[0].animations.pointing);
    const pointing = page.waitForRequest("**/Economist_Pointing.gif");
    await page.getByRole("button", { name: "ENTER ARENA" }).click();
    await pointing;
    await page.clock.fastForward(31000);
    await retry.waitFor();
    assert.equal(starts, 0);
    assert.equal(
      await page.getByRole("textbox").inputValue(),
      "Preserve the setup",
    );
    assert.deepEqual(
      await page.locator(".duel-identity").allTextContents(),
      roster.slice(0, 2).map((f) => f.name),
    );
    await release();
    broken = false;
    await page.reload();
    await page.locator(".arena-board[data-ready]").waitFor();
  } finally {
    await page.close();
  }
}
