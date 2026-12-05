import { RANKS, SUITS, type Card, type Rank, type Suit } from "./types";

export function cardId(rank: Rank, suit: Suit): string {
  return `${rank}-${suit}`;
}

export function makeCard(rank: Rank, suit: Suit): Card {
  return { rank, suit, id: cardId(rank, suit) };
}

export function freshDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push(makeCard(rank, suit));
    }
  }
  return cards;
}

/** Unbiased Fisher–Yates. */
export function shuffle<T>(items: T[]): T[] {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

export function dealHands(deck: Card[]): { hands: [Card[], Card[], Card[], Card[]]; kitty: Card[] } {
  const hands: [Card[], Card[], Card[], Card[]] = [[], [], [], []];
  let i = 0;
  for (let round = 0; round < 5; round++) {
    for (let seat = 0; seat < 4; seat++) {
      hands[seat]!.push(deck[i++]!);
    }
  }
  return { hands, kitty: deck.slice(20) };
}

export function sortHand(hand: Card[], trump: Suit | null): Card[] {
  const order: Record<Suit, number> = {
    clubs: 0,
    diamonds: 1,
    hearts: 2,
    spades: 3,
  };
  const rankOrder: Record<Rank, number> = {
    "9": 0,
    "10": 1,
    J: 2,
    Q: 3,
    K: 4,
    A: 5,
  };
  return hand.slice().sort((a, b) => {
    if (trump) {
      const at = a.suit === trump || (a.rank === "J" && a.suit === sameColor(trump)) ? 1 : 0;
      const bt = b.suit === trump || (b.rank === "J" && b.suit === sameColor(trump)) ? 1 : 0;
      if (at !== bt) return bt - at;
    }
    if (a.suit !== b.suit) return order[a.suit] - order[b.suit];
    return rankOrder[a.rank] - rankOrder[b.rank];
  });
}

export function sameColor(suit: Suit): Suit {
  if (suit === "hearts") return "diamonds";
  if (suit === "diamonds") return "hearts";
  if (suit === "clubs") return "spades";
  return "clubs";
}
