import { useState } from "react";
import { CombatScreen } from "./components/CombatScreen";
import { SetupScreen } from "./components/SetupScreen";
import type { Matchup } from "./hooks/useStartMatch";

function App() {
  const [matchId, setMatchId] = useState<string | null>(null);
  const [matchConfig, setMatchConfig] = useState<Matchup | null>(null);
  function handleMatchStarted(id: string, setup: Matchup) {
    setMatchConfig(setup);
    setMatchId(id);
  }
  const handleUpdateDebateMode = (mode: "manual" | "auto") => {
    setMatchConfig((prev) => (prev ? { ...prev, debateMode: mode } : prev));
  };

  return (
    <>
      <div className="crt-overlay" />
      <div className="vignette" />
      <main className="h-dvh relative overflow-hidden">
        {matchConfig && matchId ? (
          <CombatScreen
            key={matchId}
            matchId={matchId}
            topic={matchConfig.topic}
            stage={matchConfig.stage}
            fighterA={matchConfig.fighterA}
            fighterB={matchConfig.fighterB}
            debateMode={matchConfig.debateMode}
            onUpdateDebateMode={handleUpdateDebateMode}
            onRestart={() => setMatchId(null)}
            onMatchStarted={handleMatchStarted}
          />
        ) : (
          <SetupScreen
            initial={matchConfig}
            onMatchStarted={handleMatchStarted}
          />
        )}
      </main>
    </>
  );
}
export default App;
