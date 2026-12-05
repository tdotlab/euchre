import { sameColor } from "./deck";
import type { Card, Rank, Seat, Suit, Team, TrickPlay } from "./types";

const RANK_ORDER: Record<Rank, number> = {
  "9": 0,
  "10": 1,
  J: 2,
  Q: 3,
  K: 4,
  A: 5,
};

export function nextSeat(seat: Seat): Seat {
  return ((seat + 1) % 4) as Seat;
}

export function partnerSeat(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

export function nextActive(seat: Seat, sittingOut: Seat | null): Seat {
  let s = nextSeat(seat);
  if (sittingOut !== null && s === sittingOut) s = nextSeat(s);
  return s;
}

export function isRightBower(card: Card, trump: Suit): boolean {
  return card.rank === "J" && card.suit === trump;
}

export function isLeftBower(card: Card, trump: Suit): boolean {
  return card.rank === "J" && card.suit === sameColor(trump);
}

export function isTrump(card: Card, trump: Suit): boolean {
  return card.suit === trump || isLeftBower(card, trump);
}

export function effectiveSuit(card: Card, trump: Suit | null): Suit {
  if (!trump) return card.suit;
  if (isLeftBower(card, trump)) return trump;
  return card.suit;
}

/** Higher number wins the trick. Off-suit non-trump is 0. */
export function trickPower(card: Card, trump: Suit, lead: Suit): number {
  if (isRightBower(card, trump)) return 100;
  if (isLeftBower(card, trump)) return 90;
  if (card.suit === trump) return 70 + RANK_ORDER[card.rank];
  if (effectiveSuit(card, trump) === lead) return 10 + RANK_ORDER[card.rank];
  return 0;
}

export function legalCards(hand: Card[], trump: Suit | null, leadSuit: Suit | null): Card[] {
  if (!trump || !leadSuit) return hand.slice();
  const follows = hand.filter((c) => effectiveSuit(c, trump) === leadSuit);
  return follows.length > 0 ? follows : hand.slice();
}

export function winnerOfTrick(trick: TrickPlay[], trump: Suit, lead: Suit): Seat {
  let best = trick[0]!;
  let bestPower = trickPower(best.card, trump, lead);
  for (let i = 1; i < trick.length; i++) {
    const play = trick[i]!;
    const power = trickPower(play.card, trump, lead);
    if (power > bestPower) {
      best = play;
      bestPower = power;
    }
  }
  return best.seat;
}

export function sittingOutSeat(makerSeat: Seat | null, goingAlone: boolean): Seat | null {
  if (!goingAlone || makerSeat === null) return null;
  return partnerSeat(makerSeat);
}

export type HandKind = "made" | "march" | "loner" | "euchre";

export function scoreHand(args: {
  makerTeam: Team;
  goingAlone: boolean;
  tricksGood: number;
  tricksEvil: number;
}): { points: number; scoringTeam: Team; kind: HandKind } {
  const makerTricks = args.makerTeam === "good" ? args.tricksGood : args.tricksEvil;
  const defenders: Team = args.makerTeam === "good" ? "evil" : "good";
  if (makerTricks < 3) {
    return { points: 2, scoringTeam: defenders, kind: "euchre" };
  }
  if (makerTricks === 5) {
    if (args.goingAlone) {
      return { points: 4, scoringTeam: args.makerTeam, kind: "loner" };
    }
    return { points: 2, scoringTeam: args.makerTeam, kind: "march" };
  }
  return { points: 1, scoringTeam: args.makerTeam, kind: "made" };
}

const TRUMP_RANK_SCORE: Record<Rank, number> = {
  A: 16,
  K: 10,
  Q: 7,
  J: 0,
  "10": 3,
  "9": 1,
};

export function evaluateHand(hand: Card[], trump: Suit): number {
  let score = 0;
  let trumpCount = 0;
  for (const c of hand) {
    if (isRightBower(c, trump)) {
      score += 32;
      trumpCount++;
    } else if (isLeftBower(c, trump)) {
      score += 24;
      trumpCount++;
    } else if (c.suit === trump) {
      trumpCount++;
      score += TRUMP_RANK_SCORE[c.rank];
    } else if (c.rank === "A") {
      score += 6;
    } else if (c.rank === "K") {
      score += 2;
    }
  }
  const offSuits: Suit[] = (["clubs", "diamonds", "hearts", "spades"] as Suit[]).filter(
    (s) => s !== trump,
  );
  const voids = offSuits.filter(
    (s) => !hand.some((c) => effectiveSuit(c, trump) === s),
  ).length;
  if (trumpCount >= 2) score += voids * 4;
  return score;
}

export function cheapestWinner(
  legal: Card[],
  trump: Suit,
  lead: Suit,
  currentWinPower: number,
): Card | null {
  const winners = legal
    .filter((c) => trickPower(c, trump, lead) > currentWinPower)
    .sort((a, b) => trickPower(a, trump, lead) - trickPower(b, trump, lead));
  return winners[0] ?? null;
}

export function lowestCard(cards: Card[], trump: Suit): Card {
  return cards.slice().sort((a, b) => {
    const at = isTrump(a, trump) ? 1 : 0;
    const bt = isTrump(b, trump) ? 1 : 0;
    if (at !== bt) return at - bt;
    if (!at) return RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    return trickPower(a, trump, trump) - trickPower(b, trump, trump);
  })[0]!;
}

export function highestCard(cards: Card[], trump: Suit, lead: Suit): Card {
  return cards.slice().sort((a, b) => trickPower(b, trump, lead) - trickPower(a, trump, lead))[0]!;
}
