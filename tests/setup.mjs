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
