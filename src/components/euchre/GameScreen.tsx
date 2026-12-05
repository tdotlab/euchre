import { useEffect, useMemo, useRef } from "react";
import { PlayingCard } from "@/components/euchre/PlayingCard";
import { legalCards, sittingOutSeat } from "@/lib/euchre/rules";
import { handIsHidden, visualSeat } from "@/lib/euchre/engine";
import { useEuchre } from "@/lib/euchre/store";
import { SUIT_GLYPH, SUITS, TEAM_LABEL, type Seat, type Suit } from "@/lib/euchre/types";

const AI_MS: Record<string, [number, number]> = {
  bidding1: [520, 900],
  bidding2: [520, 900],
  discard: [480, 780],
  playing: [380, 720],
  "trick-pause": [900, 1100],
  "hand-result": [1600, 1900],
};

function delayFor(phase: string): number {
  const range = AI_MS[phase] ?? [450, 800];
  return range[0] + Math.random() * (range[1] - range[0]);
}

export function AiDriver() {
  const phase = useEuchre((s) => s.phase);
  const turn = useEuchre((s) => s.currentTurn);
  const trickLen = useEuchre((s) => s.trick.length);
  const awaiting = useEuchre((s) => s.awaitingReveal);
  const stepAi = useEuchre((s) => s.stepAi);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (awaiting) return;
    const s = useEuchre.getState();
    const autoPause = s.phase === "trick-pause";
    const autoContinue = s.phase === "hand-result";
    const seat = s.phase === "discard" ? s.dealer : s.currentTurn;
    const botTurn =
      (s.phase === "bidding1" ||
        s.phase === "bidding2" ||
        s.phase === "discard" ||
        s.phase === "playing") &&
      !s.players[seat].isHuman &&
      !s.players[seat].sittingOut;
    if (!autoPause && !autoContinue && !botTurn) return;
    timer.current = window.setTimeout(() => {
      useEuchre.getState().stepAi();
    }, delayFor(s.phase));
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [phase, turn, trickLen, awaiting, stepAi]);

  return null;
}

function ScoreTally({ value, team }: { value: number; team: "good" | "evil" }) {
  return (
    <div className={`score-tally ${team}`} aria-label={`${value} of 10 points`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={i < value ? "on" : ""} aria-hidden="true" />
      ))}
    </div>
  );
}

export function GameScreen({ onLeave, onHow }: { onLeave: () => void; onHow: () => void }) {
  const s = useEuchre();
  const view = s.viewSeat();
  const humanTurn = s.isHumanTurn();
  const sit = sittingOutSeat(s.makerSeat, s.goingAlone);
  const actor = s.phase === "discard" ? s.dealer : s.currentTurn;
  const myHand = s.players[view].hand;
  const trump = s.trump;
  const legal =
    s.phase === "playing" && humanTurn && actor === view
      ? legalCards(myHand, trump, s.leadSuit).map((c) => c.id)
      : s.phase === "discard" && humanTurn
        ? myHand.map((c) => c.id)
        : [];

  const seats = useMemo(() => {
    return ([0, 1, 2, 3] as Seat[]).map((abs) => ({
      abs,
      vis: visualSeat(abs, view),
      player: s.players[abs],
    }));
  }, [s.players, view]);

  const byVis = (v: 0 | 1 | 2 | 3) => seats.find((x) => x.vis === v)!;

  const playCard = (id: string) => {
    if (s.phase === "discard") s.dispatch({ type: "DISCARD", cardId: id });
    else s.dispatch({ type: "PLAY", cardId: id });
  };

  const trickAt = (abs: Seat) => s.trick.find((t) => t.seat === abs)?.card ?? null;

  return (
    <section className="screen game-screen">
      <div className="game-topline">
        <div>
          <span className="eyebrow">FOUR-HAND TABLE</span>
          <strong>{s.trump ? `${SUIT_GLYPH[s.trump]} is trump` : "Trump is open"}</strong>
        </div>
        <div className="topline-actions">
          <button type="button" className="button button-ghost button-small" onClick={onHow}>
            Rules
          </button>
          <button type="button" className="button button-ghost button-small" onClick={onLeave}>
            Leave table
          </button>
        </div>
      </div>

      <div className="score-row">
        <div>
          <span className="score-label">Good</span>
          <strong>{s.scoreGood}</strong>
          <ScoreTally value={s.scoreGood} team="good" />
          <em>{s.tricksGood} this hand</em>
        </div>
        <div>
          <span className="score-label">Evil</span>
          <strong>{s.scoreEvil}</strong>
          <ScoreTally value={s.scoreEvil} team="evil" />
          <em>{s.tricksEvil} this hand</em>
        </div>
      </div>

      <div className="table-frame">
      <div className="euchre-table">
        <SeatChip info={byVis(2)} dealer={s.dealer} turn={actor} sit={sit} top />
        <div className="table-mid">
          <SeatChip info={byVis(1)} dealer={s.dealer} turn={actor} sit={sit} side="left" />
          <div className="table-copy">
            <div className="kitty-row">
              {s.phase === "bidding1" && s.upcard ? (
                <PlayingCard card={s.upcard} size="md" trump={null} />
              ) : (
                <PlayingCard facedown size="sm" />
              )}
              {s.trump ? (
                <div className="trump-chip">
                  <span>TRUMP</span>
                  <strong className={s.trump === "hearts" || s.trump === "diamonds" ? "red" : ""}>
                    {SUIT_GLYPH[s.trump]}
                  </strong>
                </div>
              ) : (
                <div className="trump-chip muted">
                  <span>KITTY</span>
                  <strong>{s.kitty.length}</strong>
                </div>
              )}
            </div>
            <div className="trick-grid">
              <div className="trick-slot north">{trickAt(byVis(2).abs) && <PlayingCard card={trickAt(byVis(2).abs)} size="sm" trump={trump} />}</div>
              <div className="trick-slot west">{trickAt(byVis(1).abs) && <PlayingCard card={trickAt(byVis(1).abs)} size="sm" trump={trump} />}</div>
              <div className="trick-slot east">{trickAt(byVis(3).abs) && <PlayingCard card={trickAt(byVis(3).abs)} size="sm" trump={trump} />}</div>
              <div className="trick-slot south">{trickAt(byVis(0).abs) && <PlayingCard card={trickAt(byVis(0).abs)} size="sm" trump={trump} />}</div>
            </div>
            <div className="table-message">{s.banner}</div>
          </div>
          <SeatChip info={byVis(3)} dealer={s.dealer} turn={actor} sit={sit} side="right" />
        </div>
        <SeatChip info={byVis(0)} dealer={s.dealer} turn={actor} sit={sit} self />
      </div>
      </div>

      <div className="hand-rail" aria-label="Your hand">
        {handIsHidden(s) ? (
          <p className="hand-hidden">Hand hidden.</p>
        ) : (
          myHand.map((card, i) => {
            const can =
              (s.phase === "playing" && humanTurn && actor === view && legal.includes(card.id)) ||
              (s.phase === "discard" && humanTurn && legal.includes(card.id));
            const dim =
              (s.phase === "playing" && actor === view && !legal.includes(card.id)) ||
              (s.phase === "discard" && actor === view ? false : s.phase === "playing" && actor === view && !legal.includes(card.id));
            return (
              <PlayingCard
                key={card.id}
                card={card}
                size="lg"
                trump={trump}
                legal={can}
                dimmed={Boolean(dim) && !can}
                onClick={can ? () => playCard(card.id) : undefined}
              />
            );
          })
        )}
      </div>

      <ActionDock />

      {s.awaitingReveal && s.revealSeat !== null ? (
        <div className="pass-overlay">
          <div className="panel">
            <p className="eyebrow">HAND THE DEVICE</p>
            <h2>Pass to {s.players[s.revealSeat].name}.</h2>
            <p className="lede">Nobody else should see this hand.</p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => s.dispatch({ type: "REVEAL" })}
            >
              I am {s.players[s.revealSeat].name}
            </button>
          </div>
        </div>
      ) : null}

      {s.phase === "hand-result" && s.handResult ? (
        <div className="result-float">
          <strong>{s.handResult.summary}</strong>
          <span>
            {TEAM_LABEL.good} {s.scoreGood} · {TEAM_LABEL.evil} {s.scoreEvil}
          </span>
        </div>
      ) : null}

      {s.phase === "game-over" ? (
        <div className="pass-overlay">
          <div className="panel">
            <p className="eyebrow">TABLE CLOSED</p>
            <h2>{s.banner}</h2>
            <p className="lede">
              {TEAM_LABEL.good} {s.scoreGood} · {TEAM_LABEL.evil} {s.scoreEvil}. First to ten.
            </p>
            <button type="button" className="button button-primary" onClick={onLeave}>
              Back to the door
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SeatChip({
  info,
  dealer,
  turn,
  sit,
  top,
  side,
  self,
}: {
  info: { abs: Seat; vis: number; player: { name: string; team: string; hand: { id: string }[]; sittingOut: boolean } };
  dealer: Seat;
  turn: Seat;
  sit: Seat | null;
  top?: boolean;
  side?: "left" | "right";
  self?: boolean;
}) {
  const p = info.player;
  const classes = [
    "seat-chip",
    top ? "north" : "",
    side === "left" ? "west" : "",
    side === "right" ? "east" : "",
    self ? "south" : "",
    info.abs === turn ? "active" : "",
    p.sittingOut || sit === info.abs ? "out" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes}>
      <div className="seat-meta">
        <strong>{p.name}</strong>
        <span>{p.team === "good" ? "Good" : "Evil"}</span>
      </div>
      <div className="seat-badges">
        {info.abs === dealer ? <span className="badge badge-dealer">Dealer</span> : null}
        {info.abs === turn ? <span className="badge badge-turn">Turn</span> : null}
        {sit === info.abs ? <span className="badge badge-out">Out</span> : null}
      </div>
      {!self ? (
        side ? (
          <div className="seat-count">{p.sittingOut ? "out" : `${p.hand.length}`}</div>
        ) : (
          <div className="seat-backs">
            {Array.from({ length: p.sittingOut ? 0 : p.hand.length }, (_, i) => (
              <PlayingCard key={i} facedown size="sm" />
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}

function ActionDock() {
  const s = useEuchre();
  const human = s.isHumanTurn();
  if (s.awaitingReveal) return null;

  if (s.phase === "bidding1" && human) {
    return (
      <div className="controls">
        <AloneToggle />
        <div className="action-row">
          <button
            type="button"
            className="action-button action-call"
            onClick={() => s.dispatch({ type: "ORDER_UP", alone: s.aloneIntent })}
          >
            Order up
          </button>
          <button
            type="button"
            className="action-button action-fold"
            onClick={() => s.dispatch({ type: "PASS" })}
          >
            Pass
          </button>
        </div>
      </div>
    );
  }

  if (s.phase === "bidding2" && human) {
    const forbidden = s.turnedDownSuit;
    const stuck = s.currentTurn === s.dealer;
    return (
      <div className="controls">
        <AloneToggle />
        <div className="suit-row">
          {SUITS.map((suit: Suit) => (
            <button
              key={suit}
              type="button"
              className={`suit-btn ${suit === "hearts" || suit === "diamonds" ? "red" : ""}`}
              disabled={suit === forbidden}
              onClick={() => s.dispatch({ type: "NAME_SUIT", suit, alone: s.aloneIntent })}
            >
              {SUIT_GLYPH[suit]}
            </button>
          ))}
        </div>
        {!stuck ? (
          <button
            type="button"
            className="action-button action-fold"
            onClick={() => s.dispatch({ type: "PASS" })}
          >
            Pass
          </button>
        ) : (
          <p className="stuck-note">Dealer is stuck. Name a suit.</p>
        )}
      </div>
    );
  }

  if (s.phase === "discard" && human) {
    return (
      <div className="controls">
        <p className="stuck-note">Pick one card to discard. The upcard is already in your hand.</p>
      </div>
    );
  }

  if (s.phase === "playing" && human) {
    return (
      <div className="controls">
        <p className="stuck-note">Play a card. Follow suit if you can.</p>
      </div>
    );
  }

  return (
    <div className="controls idle">
      <p className="stuck-note">{s.banner}</p>
    </div>
  );
}

function AloneToggle() {
  const alone = useEuchre((s) => s.aloneIntent);
  const dispatch = useEuchre((s) => s.dispatch);
  return (
    <label className="alone-toggle">
      <input
        type="checkbox"
        checked={alone}
        onChange={(e) => dispatch({ type: "SET_ALONE", value: e.target.checked })}
      />
      Go alone
    </label>
  );
}
