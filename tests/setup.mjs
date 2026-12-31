import assert from "node:assert/strict";

export const setupSizes = [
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
export async function checkArtwork(page) {
  await page.locator(".arena-board[data-ready]").waitFor();
  const difference = await page.evaluate(async () => {
    const full = new Image();
    full.src = "/arena/Arena_Full.png";
    await full.decode();
    const board = document.createElement("canvas");
    board.width = full.width;
    board.height = full.height;
    const ctx = board.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(full, 0, 0);
    const pixels = () => ctx.getImageData(0, 0, full.width, full.height).data;
    const reference = pixels();
    ctx.clearRect(0, 0, full.width, full.height);
    for (const layer of document.querySelectorAll(".arena-board canvas")) {
      ctx.drawImage(
        layer,
        (full.width - layer.width) / 2,
        Math.round((parseFloat(layer.style.top) * full.height) / 100),
      );
    }
    const actual = pixels();
    let changed = 0;
    for (let i = 0; i < actual.length; i += 4) {
      if (
        actual[i + 3] !== 255 ||
        Math.max(
          ...[0, 1, 2].map((k) => Math.abs(reference[i + k] - actual[i + k])),
        ) > 5
      )
        changed++;
    }
    return changed / (full.width * full.height);
  });
  console.log("Stage pixel difference", difference);
  assert.ok(difference < 0.01);
}

export async function checkStage(page) {
  const issue = await page.evaluate(() => {
    const stage = document
      .querySelector(".arena-scenery")
      .getBoundingClientRect();
    const layers = [...document.querySelectorAll(".arena-board canvas")].map(
      (n) => n.getBoundingClientRect(),
    );
    return (
      layers.length !== 3 ||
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

export async function checkLayout(page) {
  const issues = await page.evaluate(() => {
    const errors = [];
    const rect = (selector) =>
      document.querySelector(selector).getBoundingClientRect();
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
        vs.height >
          parseFloat(
            getComputedStyle(document.querySelector(".duel-vs")).fontSize,
          ) +
            1
      )
        errors.push("VS wrapped or off center");
      const rosters = rect(".duel-rosters");
      for (const fighter of document.querySelectorAll(".duelist")) {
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

export async function checkPhone(page) {
  const slots = page.locator(".phone-slots button");
  const tiles = page.locator(".phone-roster button");
  const pick = async (side, index) => {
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
    Object.defineProperty(visualViewport, "height", {
      configurable: true,
      value: 215,
    });
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await page.locator('[data-keyboard="true"]').waitFor();
  const launch = await page.locator(".duel-launch button").boundingBox();
  assert.ok(
    launch.y + launch.height <= 215 && (await input.boundingBox()).y >= 0,
  );
  await page.evaluate(() => {
    delete visualViewport.height;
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
          [...el.parentElement.children].indexOf(el),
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
