import assert from "node:assert/strict";
import test from "node:test";

import { makeCard } from "./deck";
import {
  effectiveSuit,
  isLeftBower,
  isRightBower,
  isTrump,
  legalCards,
  scoreHand,
  trickPower,
  winnerOfTrick,
} from "./rules";
import { initialState, reduce } from "./engine";
import type { Card, GameState, Seat, Suit } from "./types";

const c = (rank: Card["rank"], suit: Suit): Card => makeCard(rank, suit);

test("bowers and effective suit follow Euchre rules", () => {
  const right = c("J", "hearts");
  const left = c("J", "diamonds");
  const ordinaryDiamond = c("A", "diamonds");

  assert.equal(isRightBower(right, "hearts"), true);
  assert.equal(isLeftBower(left, "hearts"), true);
  assert.equal(isTrump(right, "hearts"), true);
  assert.equal(isTrump(left, "hearts"), true);
  assert.equal(effectiveSuit(left, "hearts"), "hearts");
  assert.equal(effectiveSuit(ordinaryDiamond, "hearts"), "diamonds");
  assert.equal(effectiveSuit(left, null), "diamonds");
});

test("follow-suit uses effective suit, including the left bower", () => {
  const hand = [
    c("J", "diamonds"),
    c("A", "clubs"),
    c("9", "spades"),
  ];

  assert.deepEqual(
    legalCards(hand, "hearts", "hearts").map((card) => card.id),
    ["J-diamonds"],
  );
  assert.deepEqual(
    legalCards(hand, "hearts", "diamonds").map((card) => card.id),
    hand.map((card) => card.id),
  );
});

test("trick winner ranks right bower, left bower, trump, then lead suit", () => {
  const trick = [
    { seat: 0 as Seat, card: c("A", "clubs") },
    { seat: 1 as Seat, card: c("J", "diamonds") },
    { seat: 2 as Seat, card: c("J", "hearts") },
    { seat: 3 as Seat, card: c("A", "spades") },
  ];
  assert.equal(winnerOfTrick(trick, "hearts", "clubs"), 2);
  assert.equal(trickPower(c("J", "hearts"), "hearts", "clubs"), 100);
  assert.equal(trickPower(c("J", "diamonds"), "hearts", "clubs"), 90);
});

test("scoring covers made hands, marches, loners, and euchres", () => {
  assert.deepEqual(
    scoreHand({ makerTeam: "good", goingAlone: false, tricksGood: 3, tricksEvil: 2 }),
    { points: 1, scoringTeam: "good", kind: "made" },
  );
  assert.deepEqual(
    scoreHand({ makerTeam: "good", goingAlone: false, tricksGood: 5, tricksEvil: 0 }),
    { points: 2, scoringTeam: "good", kind: "march" },
  );
  assert.deepEqual(
    scoreHand({ makerTeam: "good", goingAlone: true, tricksGood: 5, tricksEvil: 0 }),
    { points: 4, scoringTeam: "good", kind: "loner" },
  );
  assert.deepEqual(
    scoreHand({ makerTeam: "good", goingAlone: false, tricksGood: 2, tricksEvil: 3 }),
    { points: 2, scoringTeam: "evil", kind: "euchre" },
  );
});

function allAi(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((player) => ({ ...player, isHuman: false })) as GameState["players"],
  };
}

test("dealer is stuck in round two and cannot pass", () => {
  let state = reduce(initialState(), {
    type: "NEW_GAME",
    playerName: "Guest",
    team: "good",
    difficulty: "parlor",
    mode: "solo",
  });
  state = allAi(state);

  for (let i = 0; i < 4; i++) state = reduce(state, { type: "PASS" });
  assert.equal(state.phase, "bidding2");
  assert.equal(state.currentTurn, ((state.dealer + 1) % 4) as Seat);

  for (let i = 0; i < 3; i++) state = reduce(state, { type: "PASS" });
  assert.equal(state.currentTurn, state.dealer);
  const before = state;
  const after = reduce(state, { type: "PASS" });
  assert.deepEqual(after, before);
});

test("reducer rejects illegal actions without changing state", () => {
  let state = reduce(initialState(), {
    type: "NEW_GAME",
    playerName: "Guest",
    team: "good",
    difficulty: "parlor",
    mode: "solo",
  });
  const before = state;
  state = reduce(state, { type: "PLAY", cardId: "not-in-hand" });
  assert.deepEqual(state, before);

  state = allAi(state);
  state = reduce(state, { type: "PASS" });
  const biddingState = state;
  state = reduce(state, { type: "NAME_SUIT", suit: state.upcard!.suit, alone: false });
  assert.deepEqual(state, biddingState);
});
