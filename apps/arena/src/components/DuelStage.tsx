import { Check, LockKeyhole } from "lucide-react";
import { useState } from "react";
import type { FighterDef } from "../../../../shared/fighter";

export type Player = 1 | 2;
type Players = Record<Player, FighterDef | null>;
const sides = [1, 2] as const;
interface StageProps {
  roster: FighterDef[];
  players: Players;
  choose: (side: Player, fighter: FighterDef) => void;
}

function Preview({
  side,
  fighter,
  lit,
}: {
  side: Player;
  fighter: FighterDef;
  lit: boolean;
}) {
  return (
    <div aria-hidden="true" className="duelist" data-side={side} data-lit={lit}>
      <img
        alt=""
        draggable={false}
        data-fighter={fighter.id}
        src={fighter.animations.idle}
      />
    </div>
  );
}

function Nameplate({
  side,
  fighter,
}: {
  side: Player;
  fighter: FighterDef | null;
}) {
  return (
    <span className="duel-plate" data-side={side}>
      <b aria-hidden>{side}</b>
      <span>
        <strong>
          Player <span className="sr-only">{side}</span>
        </strong>
        <span className="duel-identity">
          {fighter?.name ?? "Choose fighter"}
        </span>
      </span>
    </span>
  );
}

function Choice({
  fighter,
  side,
  players,
  onPick,
  onPreview,
}: {
  fighter: FighterDef;
  side: Player;
  players: Players;
  onPick: () => void;
  onPreview: (fighter: FighterDef | null) => void;
}) {
  const selected = players[side]?.id === fighter.id;
  const taken = players[side === 1 ? 2 : 1]?.id === fighter.id;
  return (
    <button
      type="button"
      disabled={taken}
      aria-pressed={selected}
      className="duel-choice"
      onClick={onPick}
      onPointerEnter={(e) => {
        if (!taken && e.pointerType === "mouse") onPreview(fighter);
      }}
      onPointerLeave={() => onPreview(null)}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) onPreview(fighter);
      }}
      onBlur={() => onPreview(null)}
    >
      <span className="fighter-title">{fighter.name}</span>
      {selected ? (
        <Check size={17} aria-hidden />
      ) : taken ? (
        <LockKeyhole size={15} aria-label="Picked by opponent" />
      ) : null}
    </button>
  );
}

export function DuelStage({ roster, players, choose }: StageProps) {
  const [preview, setPreview] = useState<{
    side: Player;
    fighter: FighterDef;
  } | null>(null);
  return (
    <>
      {sides.map((side) => {
        const hover = preview?.side === side ? preview.fighter : null;
        return (
          <Preview
            key={side}
            side={side}
            fighter={hover ?? players[side] ?? roster[side - 1]}
            lit={!!(hover || players[side])}
          />
        );
      })}
      <div className="duel-rosters">
        {sides.map((side) => (
          <section key={side} data-side={side} aria-label={`Player ${side}`}>
            <h2>
              <Nameplate side={side} fighter={players[side]} />
            </h2>
            <div className="duel-list">
              {roster.map((fighter) => (
                <Choice
                  key={fighter.id}
                  fighter={fighter}
                  players={players}
                  side={side}
                  onPick={() => {
                    setPreview(null);
                    choose(side, fighter);
                  }}
                  onPreview={(item) =>
                    setPreview(item ? { side, fighter: item } : null)
                  }
                />
              ))}
            </div>
          </section>
        ))}
        <span className="duel-vs" aria-hidden>
          VS
        </span>
      </div>
    </>
  );
}

export function PhoneStage({
  roster,
  players,
  choose,
  active,
  activate,
}: StageProps & {
  active: Player;
  activate: (side: Player) => void;
}) {
  return (
    <>
      <div className="phone-stage">
        {sides.map((side) => (
          <Preview
            key={side}
            side={side}
            fighter={players[side] ?? roster[side - 1]}
            lit={!!players[side]}
          />
        ))}
        <span className="duel-vs" aria-hidden>
          VS
        </span>
      </div>
      <div className="phone-slots">
        {sides.map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={side === active}
            onClick={() => activate(side)}
          >
            <Nameplate side={side} fighter={players[side]} />
          </button>
        ))}
      </div>
      <div className="phone-roster" data-active={active}>
        <h2 aria-live="polite">Pick for Player {active}</h2>
        <div className="duel-list">
          {roster.map((fighter) => {
            const owner = sides.find(
              (side) => players[side]?.id === fighter.id,
            );
            return (
              <button
                key={fighter.id}
                type="button"
                className="duel-choice"
                data-side={owner ?? active}
                disabled={!!owner && owner !== active}
                aria-pressed={owner === active}
                onClick={() => choose(active, fighter)}
              >
                <span className="portrait">
                  <img
                    alt=""
                    draggable={false}
                    src={fighter.animations.idle}
                    data-fighter={fighter.id}
                  />
                </span>
                <span>{fighter.name}</span>
                {owner && (
                  <b>
                    <span aria-hidden>P{owner}</span>
                    <span className="sr-only">Picked by Player {owner}</span>
                  </b>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
