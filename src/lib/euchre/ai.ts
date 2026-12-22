import { sameColor } from "./deck";
import {
  cheapestWinner,
  evaluateHand,
  highestCard,
  isLeftBower,
  isRightBower,
  isTrump,
  legalCards,
  lowestCard,
  nextSeat,
  partnerSeat,
  trickPower,
} from "./rules";
import type { Action } from "./engine";
import type { Card, Difficulty, GameState, Seat, Suit } from "./types";
import { SUITS } from "./types";

// The hand score each level wants before it calls trump or goes alone. The lower the
// bar, the more often the caller is euchred.
const BIDS: Record<
  Difficulty,
  { dealer: number; partnerDeals: number; ordering: number; naming: number; alone: number; jitter: number }
> = {
  easy: { dealer: 26, partnerDeals: 22, ordering: 36, naming: 28, alone: Infinity, jitter: 10 },
  parlor: { dealer: 30, partnerDeals: 28, ordering: 42, naming: 33, alone: 66, jitter: 3 },
  sharp: { dealer: 36, partnerDeals: 40, ordering: 52, naming: 38, alone: 75, jitter: 0 },
};

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function handPlus(hand: Card[], extra: Card | null): Card[] {
  return extra ? [...hand, extra] : hand;
}

function bestDiscard(hand: Card[], trump: Suit): Card {
  const off = hand.filter((c) => !isTrump(c, trump) && c.rank !== "A");
  if (off.length) return lowestCard(off, trump);
  const nonBower = hand.filter((c) => !isRightBower(c, trump) && !isLeftBower(c, trump));
  if (nonBower.length) return lowestCard(nonBower, trump);
  return lowestCard(hand, trump);
}

export function chooseAiAction(state: GameState): Action | null {
  const seat: Seat = state.phase === "discard" ? state.dealer : state.currentTurn;
  const me = state.players[seat];
  const d = state.difficulty;
  const bids = BIDS[d];

  if (state.phase === "trick-pause") return { type: "CLEAR_TRICK" };
  if (state.phase === "hand-result") return { type: "CONTINUE" };

  if (state.phase === "bidding1" && state.upcard) {
    const trump = state.upcard.suit;
    const isDealer = seat === state.dealer;
    const partnerIsDealer = partnerSeat(seat) === state.dealer;
    const held = handPlus(me.hand, isDealer ? state.upcard : null);
    const score = evaluateHand(held, trump) + (Math.random() * 2 - 1) * bids.jitter;
    const bar = isDealer ? bids.dealer : partnerIsDealer ? bids.partnerDeals : bids.ordering;
    return score >= bar ? { type: "ORDER_UP", alone: score >= bids.alone } : { type: "PASS" };
  }

  if (state.phase === "bidding2") {
    const forbidden = state.turnedDownSuit;
    const options = SUITS.filter((s) => s !== forbidden);
    let best: { suit: Suit; score: number } | null = null;
    for (const suit of options) {
      const score = evaluateHand(me.hand, suit);
      if (!best || score > best.score) best = { suit, score };
    }
    const stuck = seat === state.dealer;
    if (best && (stuck || best.score >= bids.naming)) {
      return { type: "NAME_SUIT", suit: best.suit, alone: best.score >= bids.alone };
    }
    return { type: "PASS" };
  }

  if (state.phase === "discard" && state.trump) {
    const card = bestDiscard(me.hand, state.trump);
    return { type: "DISCARD", cardId: card.id };
  }

  if (state.phase === "playing" && state.trump) {
    const trump = state.trump;
    const legal = legalCards(me.hand, trump, state.leadSuit);
    if (d === "easy" && Math.random() < 0.22) {
      return { type: "PLAY", cardId: pickRandom(legal).id };
    }
    const card = d === "sharp" ? chooseSharpPlay(state, seat, legal) : choosePlay(state, seat, legal);
    return { type: "PLAY", cardId: card.id };
  }

  return null;
}

function choosePlay(state: GameState, seat: Seat, legal: Card[]): Card {
  const trump = state.trump!;
  const me = state.players[seat];
  const weMake = me.team === state.makerTeam;

  if (state.trick.length === 0) {
    const offAces = legal.filter((c) => !isTrump(c, trump) && c.rank === "A");
    if (offAces.length) return pickRandom(offAces);
    if (weMake) {
      const right = legal.find((c) => isRightBower(c, trump));
      if (right) return right;
      const trumps = legal.filter((c) => isTrump(c, trump));
      if (trumps.length) return highestCard(trumps, trump, trump);
    }
    return lowestCard(legal, trump);
  }

  const lead = state.leadSuit ?? state.trick[0]!.card.suit;
  const currentWinner = currentWinningSeat(state, trump, lead);
  const partnerWinning = state.players[currentWinner].team === me.team;
  const currentPower = trickPower(
    state.trick.find((p) => p.seat === currentWinner)!.card,
    trump,
    lead,
  );
  const lastToPlay =
    state.trick.length === (state.goingAlone ? 2 : 3);

  if (partnerWinning && lastToPlay) {
    return lowestCard(legal, trump);
  }

  const winCheap = cheapestWinner(legal, trump, lead, currentPower);
  if (winCheap) {
    if (lastToPlay) return winCheap;
    if (!partnerWinning) {
      if (weMake || state.tricksGood + state.tricksEvil >= 2) {
        return highestCard(
          legal.filter((c) => trickPower(c, trump, lead) > currentPower),
          trump,
          lead,
        );
      }
      return winCheap;
    }
  }

  return lowestCard(legal, trump);
}

// Draws trump early when its team called it, trumps in as cheaply as it can, and never
// spends a winner on a trick its partner already has.
function chooseSharpPlay(state: GameState, seat: Seat, legal: Card[]): Card {
  const trump = state.trump!;
  const me = state.players[seat];

  if (state.trick.length === 0) {
    const trumps = legal.filter((c) => isTrump(c, trump));
    const off = legal.filter((c) => !isTrump(c, trump));
    const drawTrump =
      me.team === state.makerTeam &&
      (trumps.length >= 2 || trumps.some((c) => isRightBower(c, trump)));
    if (drawTrump || !off.length) return highestCard(trumps, trump, trump);
    return off.find((c) => c.rank === "A") ?? lowestCard(off, trump);
  }

  const lead = state.leadSuit ?? state.trick[0]!.card.suit;
  const winner = currentWinningSeat(state, trump, lead);
  if (state.players[winner].team === me.team) return lowestCard(legal, trump);

  const power = trickPower(state.trick.find((p) => p.seat === winner)!.card, trump, lead);
  const cheapest = cheapestWinner(legal, trump, lead, power);
  if (!cheapest) return lowestCard(legal, trump);
  const lastToPlay = state.trick.length === (state.goingAlone ? 2 : 3);
  const trumpingIn = isTrump(cheapest, trump) && lead !== trump;
  return lastToPlay || trumpingIn ? cheapest : highestCard(legal, trump, lead);
}

function currentWinningSeat(state: GameState, trump: Suit, lead: Suit): Seat {
  let best = state.trick[0]!;
  let bestPower = trickPower(best.card, trump, lead);
  for (let i = 1; i < state.trick.length; i++) {
    const play = state.trick[i]!;
    const power = trickPower(play.card, trump, lead);
    if (power > bestPower) {
      best = play;
      bestPower = power;
    }
  }
  return best.seat;
}

export function sameColorSuit(suit: Suit): Suit {
  return sameColor(suit);
}

export { nextSeat };
