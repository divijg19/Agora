import type { FighterDef } from "../types/fighter";

export interface MatchRequest {
  topic: string;
  fighter_a: string;
  fighter_b: string;
}

export interface MatchResponse {
  message: string;
  match_id: string;
}

const ENGINE_BASE = import.meta.env.VITE_ENGINE_URL || "http://localhost:8000";
const API_BASE = `${ENGINE_BASE}/api`;

export function getEngineBaseUrl(): string {
  return ENGINE_BASE;
}

export async function checkEngineHealth(): Promise<void> {
  const res = await fetch(`${ENGINE_BASE}/health`);
  if (!res.ok) {
    throw new Error("Engine health check failed");
  }
}

export async function startMatch(data: MatchRequest): Promise<string> {
  const res = await fetch(`${API_BASE}/match/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const detail = (await res.json().catch(() => null)) as {
      detail?: string;
    } | null;
    throw new Error(detail?.detail || "Failed to start match");
  }

  const json: MatchResponse = await res.json();
  return json.match_id;
}

export async function fetchRoster(): Promise<FighterDef[]> {
  const res = await fetch(`${API_BASE}/match/roster`);
  if (!res.ok) throw new Error("Failed to fetch roster");
  const json = (await res.json()) as { roster: FighterDef[] };
  return json.roster;
}
