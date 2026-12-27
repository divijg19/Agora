import { useState } from "react";
import type { FighterDef } from "../../../shared/fighter";
import { CombatScreen } from "./components/CombatScreen";
import { SetupScreen } from "./components/SetupScreen";

// To store the setup data for the Combat screen
interface MatchConfig {
  id: string;
  topic: string;
  fighterA: FighterDef;
  fighterB: FighterDef;
  debateMode: "manual" | "auto";
}

function App() {
  const [matchConfig, setMatchConfig] = useState<MatchConfig | null>(null);
  const handleMatchStarted = (
    id: string,
    topic: string,
    fighterA: FighterDef,
    fighterB: FighterDef,
    debateMode: "manual" | "auto",
  ) => {
    const matchData: MatchConfig = {
      id,
      topic,
      fighterA,
      fighterB,
      debateMode,
    };
    setMatchConfig(matchData);
  };
  const handleUpdateDebateMode = (mode: "manual" | "auto") => {
    setMatchConfig((prev) => (prev ? { ...prev, debateMode: mode } : prev));
  };

  return (
    <>
      <div className="crt-overlay" />
      <div className="vignette" />
      <main className="h-dvh relative overflow-hidden">
        {matchConfig ? (
          <CombatScreen
            key={matchConfig.id}
            matchId={matchConfig.id}
            topic={matchConfig.topic}
            fighterA={matchConfig.fighterA}
            fighterB={matchConfig.fighterB}
            debateMode={matchConfig.debateMode}
            onUpdateDebateMode={handleUpdateDebateMode}
            onRestart={() => setMatchConfig(null)}
          />
        ) : (
          <SetupScreen onMatchStarted={handleMatchStarted} />
        )}
      </main>
    </>
  );
}
export default App;
