import assert from "node:assert/strict";
import test from "node:test";

import { chooseAiAction } from "./ai";
import { reduce, initialState } from "./engine";
import type { Difficulty, GameState } from "./types";

function allAi(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((player) => ({ ...player, isHuman: false })) as GameState["players"],
  };
}

function assertCardState(state: GameState): void {
  const visible = [
    ...state.players.flatMap((player) => player.hand),
    // During discard the upcard is intentionally present in both the kitty
    // and the dealer's temporary six-card hand.
    ...(state.phase === "discard" ? state.kitty.slice(1) : state.kitty),
    ...state.trick.map((play) => play.card),
  ];
  const ids = new Set(visible.map((card) => card.id));
  assert.equal(ids.size, visible.length, `duplicate card in ${state.phase}`);
  for (const player of state.players) {
    assert.ok(player.hand.length >= 0 && player.hand.length <= 6);
    if (player.sittingOut) assert.equal(state.goingAlone, true);
  }
  assert.ok(state.tricksGood >= 0 && state.tricksEvil >= 0);
  assert.ok(state.tricksGood + state.tricksEvil <= 5);
  if (state.phase === "playing") {
    assert.ok(state.trump, "playing state must have trump");
    assert.equal(state.players[state.currentTurn].sittingOut, false);
  }
}

function withSeed<T>(seed: number, run: () => T): T {
  let randomState = seed >>> 0;
  const originalRandom = Math.random;
  Math.random = () => {
    randomState = (1664525 * randomState + 1013904223) >>> 0;
    return randomState / 0x100000000;
  };
  try {
    return run();
  } finally {
    Math.random = originalRandom;
  }
}

function runOneGame(seed: number): { steps: number; hands: number } {
  return withSeed(seed, () => {
    let state = allAi(reduce(initialState(), {
      type: "NEW_GAME",
      playerName: "Simulation",
      team: "good",
      difficulty: "parlor",
      mode: "solo",
    }));
    let steps = 0;
    let hands = 0;
    const seen = new Map<string, number>();

    while (state.phase !== "game-over") {
      assertCardState(state);
      const signature = JSON.stringify({
        phase: state.phase,
        dealer: state.dealer,
        turn: state.currentTurn,
        passCount: state.passCount,
        maker: state.makerSeat,
        trump: state.trump,
        trick: state.trick.map((play) => play.card.id),
        handSizes: state.players.map((player) => player.hand.length),
        scores: [state.scoreGood, state.scoreEvil],
      });
      const repetitions = (seen.get(signature) ?? 0) + 1;
      seen.set(signature, repetitions);
      assert.ok(repetitions <= 2, `state stalled in ${state.phase}`);

      if (++steps > 25_000) throw new Error("simulation exceeded step limit");
      if (state.phase === "hand-result") {
        hands++;
        state = reduce(state, { type: "CONTINUE" });
        state = allAi(state);
        continue;
      }
      const action = chooseAiAction(state);
      assert.ok(action, `AI returned no action in ${state.phase}`);
      const next = reduce(state, action);
      assert.notDeepEqual(next, state, `AI action made no progress in ${state.phase}`);
      state = allAi(next);
    }

    assertCardState(state);
    return { steps, hands };
  });
}

// The share of games won when each team plays at its own level.
function winRate(good: Difficulty, evil: Difficulty, games: number): number {
  let wins = 0;
  for (let game = 0; game < games; game++) {
    let state = allAi(reduce(initialState(), {
      type: "NEW_GAME",
      playerName: "Simulation",
      team: game % 2 ? "good" : "evil",
      difficulty: good,
      mode: "solo",
    }));
    while (state.phase !== "game-over") {
      const seat = state.phase === "discard" ? state.dealer : state.currentTurn;
      const difficulty = state.players[seat].team === "good" ? good : evil;
      state = reduce(state, chooseAiAction({ ...state, difficulty })!);
    }
    if (state.scoreGood >= 10) wins++;
  }
  return wins / games;
}

test("automated full-game simulation completes without stalled or invalid states", () => {
  const results = Array.from({ length: 100 }, (_, seed) => runOneGame(seed + 1));
  for (const result of results) {
    assert.ok(result.hands > 0 && result.hands < 50);
    assert.ok(result.steps < 25_000);
  }
});

test("each level beats the one below it", () => {
  withSeed(1, () => {
    assert.ok(winRate("sharp", "parlor", 600) > 0.58);
    assert.ok(winRate("parlor", "easy", 600) > 0.58);
  });
});
