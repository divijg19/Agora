import { ChevronsRight, Settings, Shuffle, X } from "lucide-react";
import "./setup.css";
import "./phone.css";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { FighterDef, Roster } from "../../../../shared/fighter";
import { type Matchup, useStartMatch } from "../hooks/useStartMatch";
import { fetchRoster, preload } from "../lib/api";
import { ArenaScenery, loadScenery } from "./ArenaScenery";
import { Modal } from "./combat/Modal";
import { DuelStage, PhoneStage, type Player } from "./DuelStage";
import { LoadingScreen } from "./LoadingScreen";
import { ModeToggle } from "./ModeToggle";

const phoneLayout = window.matchMedia(
  "(max-width: 767px), (max-width: 1024px) and (max-height: 500px)",
);
function subscribeLayout(update: () => void) {
  phoneLayout.addEventListener("change", update);
  return () => phoneLayout.removeEventListener("change", update);
}

interface SetupScreenProps {
  initial: Matchup | null;
  onMatchStarted: (id: string, setup: Matchup) => void;
}

export function SetupScreen({ initial, onMatchStarted }: SetupScreenProps) {
  const phone = useSyncExternalStore(
    subscribeLayout,
    () => phoneLayout.matches,
  );
  const [keyboard, setKeyboard] = useState<{
    height: number;
    top: number;
  } | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport || !phone) return;
    // Mobile browsers can shrink just the visual viewport for the keyboard.
    function measure() {
      if (!viewport) return;
      const reduced =
        viewport.scale === 1 && window.innerHeight - viewport.height > 100;
      setKeyboard(
        reduced ? { height: viewport.height, top: viewport.offsetTop } : null,
      );
    }
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [phone]);
  const stage = useRef<HTMLDivElement>(null);
  const introduced = useRef(!!initial);
  const [pan, setPan] = useState<Player | null>(null);
  const [active, setActive] = useState<Player>(1);
  const { start, loadingStep, error } = useStartMatch(onMatchStarted);
  const [scenery, setScenery] = useState<HTMLImageElement[]>([]);
  const [roster, setRoster] = useState<Roster | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [fighterA, setFighterA] = useState<FighterDef | null>(
    initial?.fighterA ?? null,
  );
  const [fighterB, setFighterB] = useState<FighterDef | null>(
    initial?.fighterB ?? null,
  );
  const [debateMode, setDebateMode] = useState<"manual" | "auto">(
    initial?.debateMode ?? "manual",
  );
  const [showModePanel, setShowModePanel] = useState(false);

  const randomTopics = [
    "Is AI dangerous?",
    "Remote work vs Office",
    "UBI vs Capitalism",
    "Simulation Theory",
  ] as const;

  useEffect(() => {
    if (rosterError) return;
    let active = true;
    async function load() {
      const [fighters, images] = await Promise.all([
        fetchRoster(),
        initial?.stage.images.length
          ? initial.stage.images
          : loadScenery().catch(async () => {
              await preload(["/arena/Arena_Full.png"]);
              return [];
            }),
      ]);
      await preload(fighters.map((f) => f.animations.idle));
      if (active) {
        setScenery(images);
        setRoster(fighters);
        setFighterA((prev) => fighters.find((f) => f.id === prev?.id) ?? null);
        setFighterB((prev) => fighters.find((f) => f.id === prev?.id) ?? null);
      }
    }
    load().catch(() => {
      if (active) setRosterError("Unable to load the roster or arena artwork.");
    });
    return () => {
      active = false;
    };
  }, [rosterError, initial]);

  useLayoutEffect(() => {
    const root = stage.current;
    if (!roster || !root || introduced.current) return;
    introduced.current = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const animations: Animation[] = [];
    function reveal(
      selector: string,
      delay: number,
      duration: number,
      frames: Keyframe[],
    ) {
      for (const element of root?.querySelectorAll(selector) ?? []) {
        animations.push(
          element.animate(frames, {
            delay,
            duration,
            easing: "ease-out",
            fill: "backwards",
          }),
        );
      }
    }
    // Keep the artwork opaque where one cropped layer meets the next.
    const light = [{ filter: "brightness(.15)" }, { filter: "brightness(1)" }];
    reveal('[data-layer="sky"]', 0, 450, light);
    reveal('[data-layer="crowd"]', 100, 450, light);
    reveal('[data-layer="floor"]', 200, 400, light);
    reveal(".duelist, .duel-plate", 300, 350, [
      { opacity: 0.15, translate: "0 6px" },
      { opacity: 1, translate: "0 0" },
    ]);
    const stop = () => {
      for (const animation of animations) animation.cancel();
    };
    motion.addEventListener("change", stop, { once: true });
    return () => {
      stop();
      motion.removeEventListener("change", stop);
    };
  }, [roster]);

  useEffect(() => {
    if (!pan) return;
    const settle = window.setTimeout(() => setPan(null), 850);
    return () => window.clearTimeout(settle);
  }, [pan]);

  const canStart =
    topic.trim().length >= 5 &&
    fighterA !== null &&
    fighterB !== null &&
    fighterA.id !== fighterB.id;
  const players = { 1: fighterA, 2: fighterB };
  function choose(side: Player, fighter: FighterDef) {
    if (players[side === 1 ? 2 : 1]?.id === fighter.id) return;
    if (side === 1) setFighterA(fighter);
    else setFighterB(fighter);
    const other = side === 1 ? 2 : 1;
    setActive(players[other] ? side : other);
    setPan(phone && !players[other] ? other : null);
  }

  const handleRandomTopic = () => {
    const choice =
      randomTopics[Math.floor(Math.random() * randomTopics.length)];
    setTopic(choice ?? randomTopics[0]);
  };

  if (rosterError)
    return (
      <LoadingScreen
        message={rosterError}
        retry={() => {
          setRosterError(null);
        }}
      />
    );
  if (!roster)
    return <LoadingScreen message="Connecting and loading fighters…" />;
  if (loadingStep) return <LoadingScreen message={loadingStep} />;

  const handleStart = async () => {
    if (!canStart || !fighterA || !fighterB) return;

    const origins = Array.from(
      stage.current?.querySelectorAll(".duelist") ?? [],
      (node) => {
        const { x, y, height } = node.getBoundingClientRect();
        return {
          x: x / window.innerWidth,
          y: y / window.innerHeight,
          height: height / window.innerHeight,
        };
      },
    );
    await start({
      topic,
      fighterA,
      fighterB,
      debateMode,
      stage: { images: scenery, origins },
    });
  };

  return (
    <div
      ref={stage}
      data-pan={phone && !keyboard && !showModePanel ? pan : null}
      className="setup"
      data-phone={phone}
      data-keyboard={phone && !!keyboard}
      style={phone && keyboard ? keyboard : undefined}
    >
      <ArenaScenery images={scenery} />
      <header className="duel-header">
        <h1>Select your duel</h1>
        <button
          type="button"
          aria-label="Open debate mode"
          aria-haspopup="dialog"
          onClick={() => setShowModePanel(true)}
        >
          <Settings size={20} aria-hidden />
          <span>{debateMode}</span>
        </button>
      </header>
      {showModePanel && (
        <Modal label="Debate mode" onDismiss={() => setShowModePanel(false)}>
          <div className="bg-gray-900 p-3 rounded-md border border-white/10 shadow-md">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-300 uppercase font-mono">
                Debate Mode
              </span>
              <button
                type="button"
                className="grid place-items-center"
                onClick={() => setShowModePanel(false)}
                aria-label="Close debate mode panel"
              >
                <X size={20} />
              </button>
            </div>
            <ModeToggle value={debateMode} onChange={setDebateMode} />
          </div>
        </Modal>
      )}
      {phone && (
        <PhoneStage
          roster={roster}
          players={players}
          choose={choose}
          active={active}
          activate={(side) => {
            setActive(side);
            setPan(side);
          }}
        />
      )}
      <div className="duel-topic">
        <label htmlFor="topic">Debate topic</label>
        <input
          id="topic"
          enterKeyHint="done"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing)
              e.currentTarget.blur();
          }}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={150}
          placeholder={phone ? "Enter a topic" : "What should they debate?"}
        />
        <button
          type="button"
          onClick={handleRandomTopic}
          aria-label="Randomize topic"
        >
          <Shuffle size={18} aria-hidden />
          <span>Randomize</span>
        </button>
      </div>
      {!phone && (
        <DuelStage roster={roster} players={players} choose={choose} />
      )}
      <footer className="duel-launch">
        {error && <div role="alert">{error}</div>}
        <button type="button" disabled={!canStart} onClick={handleStart}>
          {error ? "RETRY" : "ENTER ARENA"}
          <ChevronsRight aria-hidden strokeWidth={3} />
        </button>
      </footer>
    </div>
  );
}
