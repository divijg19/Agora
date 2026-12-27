import { endpoints } from "../../../../shared/endpoints";
import type { FighterDef } from "../../../../shared/fighter";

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

export async function checkEngineHealth(): Promise<void> {
  const res = await fetch(`${engine}/health`, {
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok || (await res.json()).system !== "agora_engine") {
    throw new Error("Engine health check failed");
  }
}

export async function startMatch(data: MatchRequest): Promise<string> {
  const res = await fetch(`${API_BASE}/match/start`, {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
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
  if (!json.match_id) throw new Error("Missing match ID");
  return json.match_id;
}

export async function fetchRoster(): Promise<FighterDef[]> {
  const res = await fetch(`${API_BASE}/match/roster`, {
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error("Failed to fetch roster");
  const json = (await res.json()) as { roster: FighterDef[] };
  if (!Array.isArray(json.roster) || json.roster.length < 2)
    throw new Error("Roster unavailable");
  return json.roster;
}

export async function preload(sources: string[]) {
  await Promise.all(
    [...new Set(sources)].map(async (src) => {
      const image = new Image();
      image.src = src;
      const timeout = setTimeout(() => image.removeAttribute("src"), 30000);
      try {
        await image.decode();
      } catch {
        throw new Error("Arena artwork failed to load.");
      } finally {
        clearTimeout(timeout);
      }
    }),
  );
}
