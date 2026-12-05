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

function jitter(difficulty: Difficulty): number {
  if (difficulty === "easy") return 10;
  if (difficulty === "sharp") return 0;
  return 3;
}

function threshold(base: number, difficulty: Difficulty): number {
  if (difficulty === "easy") return base + 8;
  if (difficulty === "sharp") return base - 4;
  return base;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function wouldGoAlone(score: number, difficulty: Difficulty): boolean {
  if (difficulty === "easy") return false;
  const bar = difficulty === "sharp" ? 52 : 58;
  return score >= bar;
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

  if (state.phase === "trick-pause") return { type: "CLEAR_TRICK" };
  if (state.phase === "hand-result") return { type: "CONTINUE" };

  if (state.phase === "bidding1" && state.upcard) {
    const trump = state.upcard.suit;
    const isDealer = seat === state.dealer;
    const partnerIsDealer = partnerSeat(seat) === state.dealer;
    const held = handPlus(me.hand, isDealer ? state.upcard : null);
    const score = evaluateHand(held, trump) + (Math.random() * 2 - 1) * jitter(d);
    let yes = false;
    if (isDealer) yes = score >= threshold(26, d);
    else if (partnerIsDealer) yes = score >= threshold(22, d);
    else yes = score >= threshold(36, d);
    if (yes) {
      return { type: "ORDER_UP", alone: wouldGoAlone(score, d) };
    }
    return { type: "PASS" };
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
    if (stuck && best) {
      return { type: "NAME_SUIT", suit: best.suit, alone: wouldGoAlone(best.score, d) };
    }
    if (best && best.score >= threshold(28, d)) {
      return { type: "NAME_SUIT", suit: best.suit, alone: wouldGoAlone(best.score, d) };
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
    const card = choosePlay(state, seat, legal);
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
