export type Suit = "clubs" | "diamonds" | "hearts" | "spades";
export type Rank = "9" | "10" | "J" | "Q" | "K" | "A";
export type Team = "good" | "evil";
export type Seat = 0 | 1 | 2 | 3;
export type Difficulty = "easy" | "parlor" | "sharp";
export type PlayMode = "solo" | "hotseat";

export type Phase =
  | "title"
  | "bidding1"
  | "discard"
  | "bidding2"
  | "playing"
  | "trick-pause"
  | "hand-result"
  | "game-over"
  | "pass-device";

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

export interface Player {
  seat: Seat;
  name: string;
  isHuman: boolean;
  team: Team;
  hand: Card[];
  sittingOut: boolean;
}

export interface TrickPlay {
  seat: Seat;
  card: Card;
}

export interface HandResult {
  makerTeam: Team;
  goingAlone: boolean;
  tricksGood: number;
  tricksEvil: number;
  points: number;
  scoringTeam: Team;
  kind: "made" | "march" | "loner" | "euchre";
  summary: string;
}

export interface GameState {
  phase: Phase;
  mode: PlayMode;
  difficulty: Difficulty;
  playerName: string;
  humanTeam: Team;
  players: [Player, Player, Player, Player];
  dealer: Seat;
  currentTurn: Seat;
  kitty: Card[];
  upcard: Card | null;
  trump: Suit | null;
  turnedDownSuit: Suit | null;
  makerSeat: Seat | null;
  makerTeam: Team | null;
  goingAlone: boolean;
  aloneIntent: boolean;
  leadSuit: Suit | null;
  trick: TrickPlay[];
  lastTrick: TrickPlay[];
  lastTrickWinner: Seat | null;
  tricksGood: number;
  tricksEvil: number;
  scoreGood: number;
  scoreEvil: number;
  gamesGood: number;
  gamesEvil: number;
  passCount: number;
  banner: string;
  handResult: HandResult | null;
  awaitingReveal: boolean;
  revealSeat: Seat | null;
}

export const SUITS: Suit[] = ["clubs", "diamonds", "hearts", "spades"];
export const RANKS: Rank[] = ["9", "10", "J", "Q", "K", "A"];

export const SUIT_GLYPH: Record<Suit, string> = {
  clubs: "\u2663\uFE0E",
  diamonds: "\u2666\uFE0E",
  hearts: "\u2665\uFE0E",
  spades: "\u2660\uFE0E",
};

export const SUIT_COLOR: Record<Suit, "red" | "black"> = {
  clubs: "black",
  diamonds: "red",
  hearts: "red",
  spades: "black",
};

export const TEAM_LABEL: Record<Team, string> = {
  good: "Good",
  evil: "Evil",
};

export const GOOD_BOTS = ["Mercy", "Grace"] as const;
export const EVIL_BOTS = ["Hex", "Vesper"] as const;
