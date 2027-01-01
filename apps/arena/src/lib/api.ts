import { endpoints } from "../../../../shared/endpoints";
import { parseRoster, type Roster } from "../../../../shared/fighter";

export interface MatchRequest {
  topic: string;
  fighter_a: string;
  fighter_b: string;
}

export interface MatchResponse {
  message: string;
  match_id: string;
}

export const { engine } = endpoints(import.meta.env.DEV);
const API_BASE = `${engine}/api`;
const REQUEST_TIMEOUT = 60000;

async function request(input: string, init: RequestInit) {
  try {
    return await fetch(input, init);
  } catch (error) {
    if ((error as { name?: unknown } | null)?.name === "TimeoutError") {
      throw new Error(
        "The arena engine took too long to respond. Please try again.",
      );
    }
    throw new Error(
      "Could not reach the arena engine. Check your connection or browser extensions, then retry.",
    );
  }
}

export async function checkEngineHealth(): Promise<void> {
  const res = await request(`${engine}/`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!res.ok || (await res.json()).system !== "agora_engine") {
    throw new Error("Engine health check failed");
  }
}

export async function startMatch(data: MatchRequest): Promise<string> {
  const res = await request(`${API_BASE}/match/start`, {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    if (res.status === 429 || res.status === 503)
      throw new Error("Arena busy. Try again shortly.");
    const detail = (await res.json().catch(() => null)) as {
      detail?: string;
    } | null;
    throw new Error(
      typeof detail?.detail === "string"
        ? detail.detail
        : "Failed to start match",
    );
  }

  const json: MatchResponse = await res.json();
  if (typeof json?.match_id !== "string" || !json.match_id.trim()) {
    throw new Error("The engine did not return a match ID. Please retry.");
  }
  return json.match_id.trim();
}

export async function fetchRoster(): Promise<Roster> {
  const res = await request(`${API_BASE}/match/roster`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!res.ok) throw new Error("Failed to fetch roster");
  return parseRoster(await res.json());
}

// Four fighters with two poses each. Keep only successfully decoded sprites.
const sprites = new Map<string, HTMLImageElement>();
export function decodedSprite(src: string) {
  return sprites.get(src);
}

export function preload(sources: string[]) {
  return Promise.all(
    [...new Set(sources)].map(async (src) => {
      const existing = decodedSprite(src);
      if (existing) return existing;
      const image = new Image();
      image.src = src;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const deadline = new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          image.removeAttribute("src");
          reject(new Error("Arena artwork timed out."));
        }, 30000);
      });
      try {
        await Promise.race([image.decode(), deadline]);
        if (src.startsWith("/sprites/")) {
          const oldest = sprites.keys().next().value;
          if (sprites.size >= 8 && oldest) sprites.delete(oldest);
          sprites.set(src, image);
        }
        return image;
      } catch {
        throw new Error("Arena artwork failed to load.");
      } finally {
        clearTimeout(timeout);
      }
    }),
  );
}
