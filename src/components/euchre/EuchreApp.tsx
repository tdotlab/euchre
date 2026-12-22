import { useEffect, useRef, useState } from "react";
import { AiDriver, GameScreen } from "@/components/euchre/GameScreen";
import { HowToPlay } from "@/components/euchre/HowToPlay";
import { TitleScreen } from "@/components/euchre/TitleScreen";
import { recordGame, loadStats, saveStats } from "@/lib/euchre/stats";
import { useEuchre } from "@/lib/euchre/store";
import type { HandResult } from "@/lib/euchre/types";

export function EuchreApp() {
  const phase = useEuchre((s) => s.phase);
  const dispatch = useEuchre((s) => s.dispatch);
  const playerName = useEuchre((s) => s.playerName);
  const [how, setHow] = useState(false);
  const [tallied, setTallied] = useState(false);
  const handResults = useRef<HandResult[]>([]);

  const handResult = useEuchre((s) => s.handResult);
  const scoreGood = useEuchre((s) => s.scoreGood);
  const scoreEvil = useEuchre((s) => s.scoreEvil);

  useEffect(() => {
    // The hand that ends the game goes straight to game-over.
    if ((phase === "hand-result" || phase === "game-over") && handResult) {
      handResults.current = [...handResults.current, handResult];
    }
  }, [phase, scoreGood, scoreEvil, handResult]);

  const humanTeam = useEuchre((s) => s.humanTeam);

  useEffect(() => {
    if (phase !== "game-over" || tallied) return;
    const won =
      (humanTeam === "good" && scoreGood >= 10) ||
      (humanTeam === "evil" && scoreEvil >= 10);
    const results = handResults.current;
    recordGame(loadStats(), {
      won,
      euchres: results.filter(
        (result) => result.kind === "euchre" && result.scoringTeam === humanTeam,
      ).length,
      euchred: results.filter(
        (result) => result.kind === "euchre" && result.makerTeam === humanTeam,
      ).length,
      loners: results.filter(
        (result) => result.kind === "loner" && result.scoringTeam === humanTeam,
      ).length,
      marches: results.filter(
        (result) => result.kind === "march" && result.scoringTeam === humanTeam,
      ).length,
    });
    setTallied(true);
  }, [phase, tallied, humanTeam, scoreGood, scoreEvil]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") saveStats(loadStats());
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  const leave = () => {
    dispatch({ type: "TITLE" });
    setTallied(false);
    handResults.current = [];
  };

  return (
    <div className="app-shell">
      {phase === "title" ? (
        <TitleScreen
          defaultName={playerName}
          onHow={() => setHow(true)}
          onStart={(opts) => {
            setTallied(false);
            handResults.current = [];
            dispatch({ type: "NEW_GAME", ...opts });
          }}
        />
      ) : (
        <>
          <AiDriver />
          <GameScreen onLeave={leave} onHow={() => setHow(true)} />
        </>
      )}
      {how ? <HowToPlay onClose={() => setHow(false)} /> : null}
    </div>
  );
}
