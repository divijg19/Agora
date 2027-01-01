import { expect, test } from "bun:test";
import { version } from "../package.json";
import { endpoints } from "../shared/endpoints";

test("production origins use HTTPS; development stays local", () => {
  for (const url of Object.values(endpoints(false))) {
    expect(new URL(url).protocol).toBe("https:");
    expect(new URL(url).origin).toBe(url);
  }
  expect(endpoints(true).engine).toBe("http://localhost:8000");
});

test("Docker project metadata follows the release manifest", async () => {
  const engine = Bun.TOML.parse(
    await Bun.file("apps/engine/pyproject.toml").text(),
  );
  expect(engine).toMatchObject({ project: { version } });
});
