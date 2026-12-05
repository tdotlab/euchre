import { useMemo, useState } from "react";
import { loadStats } from "@/lib/euchre/stats";
import type { Difficulty, PlayMode, Team } from "@/lib/euchre/types";

interface Props {
  defaultName: string;
  onStart: (opts: {
    playerName: string;
    team: Team;
    difficulty: Difficulty;
    mode: PlayMode;
    names?: [string, string, string, string];
  }) => void;
  onHow: () => void;
}

export function TitleScreen({ defaultName, onStart, onHow }: Props) {
  const stats = useMemo(() => loadStats(), []);
  const [name, setName] = useState(defaultName || "Guest");
  const [team, setTeam] = useState<Team>("good");
  const [difficulty, setDifficulty] = useState<Difficulty>("parlor");
  const [hotseat, setHotseat] = useState(false);
  const [names, setNames] = useState<[string, string, string, string]>([
    name,
    "West",
    "North",
    "East",
  ]);

  const start = (mode: PlayMode) => {
    onStart({
      playerName: name,
      team,
      difficulty,
      mode,
      names: mode === "hotseat" ? names : undefined,
    });
  };

  return (
    <section className="screen landing-screen">
      <div className="landing-intro">
        <p className="eyebrow">A POCKET-SIZE FOUR-HAND TABLE</p>
        <h1>
          Call trump.
          <br />
          <em>Mind the bowers.</em>
        </h1>
        <p className="lede">
          Learn the Great Lakes card game without recruiting three patient relatives.
          Play the table, or pass one device around the room.
        </p>
        <div className="landing-notes" aria-label="Game details">
          <span>24 cards</span>
          <span>2 teams</span>
          <span>First to 10</span>
        </div>
        <button type="button" className="text-link tutorial-launch" onClick={onHow}>
          Open the pocket field guide <span aria-hidden="true">↗</span>
        </button>
      </div>

      <div className="panel landing-panel">
        <div className="slip-heading">
          <div>
            <p className="eyebrow">DEAL SLIP / 01</p>
            <h2>Take a seat.</h2>
          </div>
          <span className="slip-suits" aria-hidden="true">♣ ◆ ♠ ♥</span>
        </div>

        <label className="field-label" htmlFor="playerName">Player</label>
        <input
          id="playerName"
          className="text-input"
          maxLength={12}
          autoComplete="nickname"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setNames((n) => [e.target.value || "You", n[1], n[2], n[3]]);
          }}
          placeholder="Enter a name"
        />

        <fieldset className="choice-set">
          <legend className="field-label">Side</legend>
          <div className="choice-row">
            <button type="button" aria-pressed={team === "good"} className={team === "good" ? "choice selected" : "choice"} onClick={() => setTeam("good")}>
              Good <small>Seats 1 + 3</small>
            </button>
            <button type="button" aria-pressed={team === "evil"} className={team === "evil" ? "choice selected" : "choice"} onClick={() => setTeam("evil")}>
              Evil <small>Seats 2 + 4</small>
            </button>
          </div>
        </fieldset>

        <fieldset className="choice-set">
          <legend className="field-label">Table</legend>
          <div className="choice-row difficulty-row">
            {(["easy", "parlor", "sharp"] as Difficulty[]).map((d) => (
              <button key={d} type="button" aria-pressed={difficulty === d} className={difficulty === d ? "choice selected" : "choice"} onClick={() => setDifficulty(d)}>
                {d === "easy" ? "Easy" : d === "parlor" ? "Parlor" : "Sharp"}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="deal-actions">
          <button type="button" className="button button-primary" onClick={() => start("solo")}>
            Deal against three <span aria-hidden="true">→</span>
          </button>
          <button type="button" aria-expanded={hotseat} className="button button-secondary" onClick={() => setHotseat((v) => !v)}>
            Pass the device
          </button>
        </div>

        {hotseat ? (
          <div className="hotseat-box">
            <p className="eyebrow">FOUR NAMES / PARTNERS SIT ACROSS</p>
            {(["You", "Left", "Partner", "Right"] as const).map((label, i) => (
              <label key={label} className="mini-field">
                <span>{label}</span>
                <input className="text-input" maxLength={12} value={names[i]} onChange={(e) => {
                  const next = [...names] as [string, string, string, string];
                  next[i] = e.target.value;
                  setNames(next);
                }} />
              </label>
            ))}
            <button type="button" className="button button-primary" onClick={() => start("hotseat")}>Deal the table <span aria-hidden="true">→</span></button>
          </div>
        ) : null}

        <p className="local-stats">
          {stats.gamesPlayed === 0 ? "Fresh scorecard — no tables on this device." : `${stats.gamesWon} tables won / ${stats.gamesPlayed} played · ${stats.euchres} euchres · ${stats.loners} loners`}
        </p>
      </div>
    </section>
  );
}
