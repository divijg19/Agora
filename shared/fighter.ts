export interface FighterDef {
  id: string;
  name: string;
  tagline: string;
  voice: string;
  strategy: string;
  weakness: string;
  color: string;
  animations: {
    idle: string;
    pointing: string;
    attack: string;
    stun: string;
    special: string;
  };
}

export type Roster = [FighterDef, FighterDef, ...FighterDef[]];

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function fighter(value: unknown): value is FighterDef {
  if (!record(value)) return false;
  const { id, color, animations } = value;
  if (
    typeof id !== "string" ||
    !/^[a-z][a-z0-9_-]*$/.test(id) ||
    typeof color !== "string" ||
    !/^bg-(red|blue|green|purple)-600$/.test(color) ||
    !record(animations)
  )
    return false;
  return (
    ["name", "tagline", "voice", "strategy", "weakness"].every((key) => {
      const field = value[key];
      return typeof field === "string" && !!field.trim();
    }) &&
    ["idle", "pointing", "attack", "stun", "special"].every((key) => {
      const src = animations[key];
      return (
        typeof src === "string" && /^\/sprites\/[\w-]+\/[\w-]+\.gif$/.test(src)
      );
    })
  );
}

function validRoster(items: unknown): items is Roster {
  return (
    Array.isArray(items) &&
    items.length >= 2 &&
    items.every(fighter) &&
    new Set(items.map((f) => f.id)).size === items.length
  );
}

export function parseRoster(payload: unknown): Roster {
  if (!record(payload) || !validRoster(payload.roster))
    throw new Error("Roster unavailable");
  return payload.roster;
}
