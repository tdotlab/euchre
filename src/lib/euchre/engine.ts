import { dealHands, freshDeck, shuffle, sortHand } from "./deck";
import {
  evaluateHand,
  isLeftBower,
  isTrump,
  legalCards,
  nextActive,
  nextSeat,
  partnerSeat,
  scoreHand,
  sittingOutSeat,
  winnerOfTrick,
} from "./rules";
import {
  EVIL_BOTS,
  GOOD_BOTS,
  SUIT_GLYPH,
  TEAM_LABEL,
  type Card,
  type Difficulty,
  type GameState,
  type HandResult,
  type Phase,
  type PlayMode,
  type Player,
  type Seat,
  type Suit,
  type Team,
} from "./types";

export type Action =
  | {
      type: "NEW_GAME";
      playerName: string;
      team: Team;
      difficulty: Difficulty;
      mode: PlayMode;
      names?: [string, string, string, string];
    }
  | { type: "PASS" }
  | { type: "ORDER_UP"; alone: boolean }
  | { type: "NAME_SUIT"; suit: Suit; alone: boolean }
  | { type: "DISCARD"; cardId: string }
  | { type: "PLAY"; cardId: string }
  | { type: "CLEAR_TRICK" }
  | { type: "CONTINUE" }
  | { type: "REVEAL" }
  | { type: "TITLE" }
  | { type: "SET_ALONE"; value: boolean };

const emptyPlayers = (): [Player, Player, Player, Player] =>
  ([0, 1, 2, 3] as Seat[]).map((seat) => ({
    seat,
    name: "",
    isHuman: false,
    team: seat % 2 === 0 ? ("good" as const) : ("evil" as const),
    hand: [],
    sittingOut: false,
  })) as unknown as [Player, Player, Player, Player];

export function initialState(): GameState {
  return {
    phase: "title",
    mode: "solo",
    difficulty: "parlor",
    playerName: "Guest",
    humanTeam: "good",
    players: emptyPlayers(),
    dealer: 3,
    currentTurn: 0,
    kitty: [],
    upcard: null,
    trump: null,
    turnedDownSuit: null,
    makerSeat: null,
    makerTeam: null,
    goingAlone: false,
    aloneIntent: false,
    leadSuit: null,
    trick: [],
    lastTrick: [],
    lastTrickWinner: null,
    tricksGood: 0,
    tricksEvil: 0,
    scoreGood: 0,
    scoreEvil: 0,
    gamesGood: 0,
    gamesEvil: 0,
    passCount: 0,
    banner: "",
    handResult: null,
    awaitingReveal: false,
    revealSeat: null,
  };
}

function makePlayers(
  mode: PlayMode,
  playerName: string,
  humanTeam: Team,
  names?: [string, string, string, string],
): [Player, Player, Player, Player] {
  const opp: Team = humanTeam === "good" ? "evil" : "good";
  const sameBots = humanTeam === "good" ? GOOD_BOTS : EVIL_BOTS;
  const oppBots = humanTeam === "good" ? EVIL_BOTS : GOOD_BOTS;
  const label = (seat: Seat, fallback: string) =>
    names?.[seat]?.trim() || fallback;

  const seats: Player[] = [
    {
      seat: 0,
      name: label(0, playerName.trim() || "You"),
      isHuman: true,
      team: humanTeam,
      hand: [],
      sittingOut: false,
    },
    {
      seat: 1,
      name: label(1, mode === "hotseat" ? "West" : oppBots[0]),
      isHuman: mode === "hotseat",
      team: opp,
      hand: [],
      sittingOut: false,
    },
    {
      seat: 2,
      name: label(2, mode === "hotseat" ? "North" : sameBots[1]),
      isHuman: mode === "hotseat",
      team: humanTeam,
      hand: [],
      sittingOut: false,
    },
    {
      seat: 3,
      name: label(3, mode === "hotseat" ? "East" : oppBots[1]),
      isHuman: mode === "hotseat",
      team: opp,
      hand: [],
      sittingOut: false,
    },
  ];
  return seats as [Player, Player, Player, Player];
}

function withPlayers(
  state: GameState,
  players: [Player, Player, Player, Player],
): GameState {
  return { ...state, players };
}

function patchPlayer(state: GameState, seat: Seat, patch: Partial<Player>): GameState {
  const players = state.players.map((p, i) =>
    i === seat ? { ...p, ...patch } : p,
  ) as [Player, Player, Player, Player];
  return { ...state, players };
}

function maybeReveal(state: GameState, next: Seat, fromSeat: Seat): GameState {
  if (state.mode !== "hotseat") return { ...state, awaitingReveal: false, revealSeat: null };
  const nxt = state.players[next];
  if (!nxt.isHuman) return { ...state, awaitingReveal: false, revealSeat: null };
  if (next === fromSeat) return { ...state, awaitingReveal: false, revealSeat: null };
  return { ...state, awaitingReveal: true, revealSeat: next };
}

function deal(state: GameState): GameState {
  const deck = shuffle(freshDeck());
  const { hands, kitty } = dealHands(deck);
  const players = state.players.map((p, i) => ({
    ...p,
    hand: sortHand(hands[i]!, null),
    sittingOut: false,
  })) as [Player, Player, Player, Player];
  const first = nextSeat(state.dealer);
  const dealt: GameState = {
    ...state,
    players,
    kitty,
    upcard: kitty[0] ?? null,
    trump: null,
    turnedDownSuit: null,
    makerSeat: null,
    makerTeam: null,
    goingAlone: false,
    aloneIntent: false,
    leadSuit: null,
    trick: [],
    lastTrick: [],
    lastTrickWinner: null,
    tricksGood: 0,
    tricksEvil: 0,
    passCount: 0,
    banner: `${players[state.dealer].name} deals. Upcard is ${cardLabel(kitty[0]!)}.`,
    handResult: null,
    phase: "bidding1",
    currentTurn: first,
  };
  return maybeReveal(dealt, first, state.dealer);
}

function cardLabel(card: Card): string {
  return `${card.rank}${SUIT_GLYPH[card.suit]}`;
}

function beginPlay(state: GameState): GameState {
  const sit = sittingOutSeat(state.makerSeat, state.goingAlone);
  const players = state.players.map((p) => ({
    ...p,
    sittingOut: sit === p.seat,
    hand: sortHand(p.hand, state.trump),
  })) as [Player, Player, Player, Player];
  const lead = nextActive(state.dealer, sit);
  const trump = state.trump!;
  const maker = players[state.makerSeat ?? 0];
  const alone = state.goingAlone ? " Going alone." : "";
  const next: GameState = {
    ...state,
    players,
    phase: "playing",
    currentTurn: lead,
    leadSuit: null,
    trick: [],
    banner: `${maker.name} makes ${SUIT_GLYPH[trump]} trump.${alone}`,
  };
  return maybeReveal(next, lead, state.currentTurn);
}

function finishOrderUp(state: GameState, maker: Seat, alone: boolean): GameState {
  const trump = state.upcard!.suit;
  let next: GameState = {
    ...state,
    trump,
    makerSeat: maker,
    makerTeam: state.players[maker].team,
    goingAlone: alone,
    aloneIntent: false,
    phase: "discard",
    currentTurn: state.dealer,
    banner: `${state.players[maker].name} orders it up${alone ? " and goes alone" : ""}. ${state.players[state.dealer].name} discards.`,
  };
  next = patchPlayer(next, state.dealer, {
    hand: sortHand([...state.players[state.dealer].hand, state.upcard!], trump),
  });
  return maybeReveal(next, state.dealer, maker);
}

function applyScore(state: GameState): GameState {
  const resultBits = scoreHand({
    makerTeam: state.makerTeam!,
    goingAlone: state.goingAlone,
    tricksGood: state.tricksGood,
    tricksEvil: state.tricksEvil,
  });
  const makerName = state.players[state.makerSeat ?? 0].name;
  let summary: string;
  if (resultBits.kind === "euchre") {
    summary = `${TEAM_LABEL[resultBits.scoringTeam]} euchres ${makerName}. +${resultBits.points}.`;
  } else if (resultBits.kind === "loner") {
    summary = `${makerName} takes all five alone. +4.`;
  } else if (resultBits.kind === "march") {
    summary = `${TEAM_LABEL[resultBits.scoringTeam]} marches. +2.`;
  } else {
    summary = `${TEAM_LABEL[resultBits.scoringTeam]} makes it. +1.`;
  }
  const handResult: HandResult = {
    makerTeam: state.makerTeam!,
    goingAlone: state.goingAlone,
    tricksGood: state.tricksGood,
    tricksEvil: state.tricksEvil,
    points: resultBits.points,
    scoringTeam: resultBits.scoringTeam,
    kind: resultBits.kind,
    summary,
  };
  let scoreGood = state.scoreGood;
  let scoreEvil = state.scoreEvil;
  if (resultBits.scoringTeam === "good") scoreGood += resultBits.points;
  else scoreEvil += resultBits.points;

  const gameOver = scoreGood >= 10 || scoreEvil >= 10;
  let gamesGood = state.gamesGood;
  let gamesEvil = state.gamesEvil;
  let phase: Phase = "hand-result";
  let banner = summary;
  if (gameOver) {
    const winner: Team = scoreGood >= 10 ? "good" : "evil";
    if (winner === "good") gamesGood += 1;
    else gamesEvil += 1;
    phase = "game-over";
    banner =
      winner === "good"
        ? "Good takes the table."
        : "Evil takes the table.";
  }

  return {
    ...state,
    scoreGood,
    scoreEvil,
    gamesGood,
    gamesEvil,
    phase,
    banner,
    handResult,
    awaitingReveal: false,
    revealSeat: null,
  };
}

export function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "TITLE":
      return {
        ...initialState(),
        gamesGood: state.gamesGood,
        gamesEvil: state.gamesEvil,
        playerName: state.playerName,
        humanTeam: state.humanTeam,
        difficulty: state.difficulty,
      };
    case "SET_ALONE":
      return { ...state, aloneIntent: action.value };
    case "REVEAL":
      return { ...state, awaitingReveal: false };
    case "NEW_GAME": {
      const base: GameState = {
        ...initialState(),
        gamesGood: state.gamesGood,
        gamesEvil: state.gamesEvil,
        phase: "bidding1",
        mode: action.mode,
        difficulty: action.difficulty,
        playerName: action.playerName.trim() || "Guest",
        humanTeam: action.team,
        players: makePlayers(
          action.mode,
          action.playerName,
          action.team,
          action.names,
        ),
        dealer: 3,
      };
      return deal(base);
    }
    case "PASS": {
      if (state.phase !== "bidding1" && state.phase !== "bidding2") return state;
      const passer = state.players[state.currentTurn];
      if (state.phase === "bidding1") {
        const passCount = state.passCount + 1;
        if (passCount >= 4) {
          const first = nextSeat(state.dealer);
          const next: GameState = {
            ...state,
            phase: "bidding2",
            aloneIntent: false,
            passCount: 0,
            turnedDownSuit: state.upcard?.suit ?? null,
            currentTurn: first,
            banner: `Everyone passed. ${cardLabel(state.upcard!)} is turned down. Name a suit.`,
            upcard: state.upcard,
          };
          return maybeReveal(next, first, state.currentTurn);
        }
        const nxt = nextSeat(state.currentTurn);
        const next = {
          ...state,
          aloneIntent: false,
          passCount,
          currentTurn: nxt,
          banner: `${passer.name} passes.`,
        };
        return maybeReveal(next, nxt, state.currentTurn);
      }
      // bidding2 — dealer is stuck
      if (state.currentTurn === state.dealer) return state;
      const nxt = nextSeat(state.currentTurn);
      const next = {
        ...state,
        aloneIntent: false,
        passCount: state.passCount + 1,
        currentTurn: nxt,
        banner: `${passer.name} passes.`,
      };
      return maybeReveal(next, nxt, state.currentTurn);
    }
    case "ORDER_UP": {
      if (state.phase !== "bidding1" || !state.upcard) return state;
      return finishOrderUp(state, state.currentTurn, action.alone);
    }
    case "NAME_SUIT": {
      if (state.phase !== "bidding2") return state;
      if (state.turnedDownSuit && action.suit === state.turnedDownSuit) return state;
      const maker = state.currentTurn;
      const sit = sittingOutSeat(maker, action.alone);
      let next: GameState = {
        ...state,
        trump: action.suit,
        makerSeat: maker,
        makerTeam: state.players[maker].team,
        goingAlone: action.alone,
        aloneIntent: false,
      };
      if (sit !== null) next = patchPlayer(next, sit, { sittingOut: true });
      return beginPlay(next);
    }
    case "DISCARD": {
      if (state.phase !== "discard") return state;
      const dealer = state.players[state.dealer];
      const card = dealer.hand.find((c) => c.id === action.cardId);
      if (!card) return state;
      const hand = dealer.hand.filter((c) => c.id !== action.cardId);
      let next = patchPlayer(state, state.dealer, { hand: sortHand(hand, state.trump) });
      next = {
        ...next,
        kitty: next.kitty.slice(1),
      };
      return beginPlay(next);
    }
    case "PLAY": {
      if (state.phase !== "playing" || !state.trump) return state;
      const player = state.players[state.currentTurn];
      if (player.sittingOut) return state;
      const card = player.hand.find((c) => c.id === action.cardId);
      if (!card) return state;
      const legal = legalCards(player.hand, state.trump, state.leadSuit);
      if (!legal.some((c) => c.id === card.id)) return state;

      const leadSuit =
        state.trick.length === 0
          ? isLeftBower(card, state.trump)
            ? state.trump
            : card.suit
          : state.leadSuit;
      const trick = [...state.trick, { seat: state.currentTurn, card }];
      const hand = player.hand.filter((c) => c.id !== card.id);
      let next = patchPlayer(state, state.currentTurn, { hand });
      const needed = next.goingAlone ? 3 : 4;
      if (trick.length >= needed) {
        const winner = winnerOfTrick(trick, next.trump!, leadSuit!);
        const winTeam = next.players[winner].team;
        return {
          ...next,
          trick,
          lastTrick: trick,
          lastTrickWinner: winner,
          leadSuit,
          phase: "trick-pause",
          tricksGood: next.tricksGood + (winTeam === "good" ? 1 : 0),
          tricksEvil: next.tricksEvil + (winTeam === "evil" ? 1 : 0),
          banner: `${next.players[winner].name} takes it.`,
          awaitingReveal: false,
        };
      }
      const sit = sittingOutSeat(next.makerSeat, next.goingAlone);
      const nxt = nextActive(state.currentTurn, sit);
      next = {
        ...next,
        trick,
        leadSuit,
        currentTurn: nxt,
        banner: `${player.name} plays ${cardLabel(card)}.`,
      };
      return maybeReveal(next, nxt, state.currentTurn);
    }
    case "CLEAR_TRICK": {
      if (state.phase !== "trick-pause") return state;
      const tricksPlayed = state.tricksGood + state.tricksEvil;
      if (tricksPlayed >= 5) {
        return applyScore({ ...state, trick: [], leadSuit: null });
      }
      const winner = state.lastTrickWinner ?? 0;
      const next: GameState = {
        ...state,
        phase: "playing",
        trick: [],
        leadSuit: null,
        currentTurn: winner,
        lastTrick: [],
        banner: `${state.players[winner].name} leads.`,
      };
      return maybeReveal(next, winner, state.currentTurn);
    }
    case "CONTINUE": {
      if (state.phase !== "hand-result") return state;
      const dealer = nextSeat(state.dealer);
      const next = {
        ...state,
        dealer,
        currentTurn: dealer,
      };
      return deal(next);
    }
    default:
      return state;
  }
}

export function handIsHidden(state: GameState): boolean {
  return state.awaitingReveal || (state.mode === "hotseat" && state.phase === "trick-pause");
}

export function viewSeat(state: GameState): Seat {
  if (state.mode !== "hotseat") return 0;
  if (state.awaitingReveal && state.revealSeat !== null) return state.revealSeat;
  if (state.phase === "discard") return state.dealer;
  if (state.phase === "trick-pause") return state.lastTrickWinner ?? state.currentTurn;
  if (state.phase === "hand-result" || state.phase === "game-over" || state.phase === "title") {
    return 0;
  }
  return state.currentTurn;
}

export function visualSeat(absolute: Seat, view: Seat): 0 | 1 | 2 | 3 {
  return ((absolute - view + 4) % 4) as 0 | 1 | 2 | 3;
}

export function currentPlayerIsHuman(state: GameState): boolean {
  if (state.awaitingReveal) return false;
  const seat =
    state.phase === "discard" ? state.dealer : state.currentTurn;
  return state.players[seat].isHuman && !state.players[seat].sittingOut;
}

export function needsAi(state: GameState): boolean {
  if (state.phase === "title" || state.phase === "game-over" || state.phase === "hand-result") {
    return false;
  }
  if (state.awaitingReveal) return false;
  if (state.phase === "trick-pause") return true;
  const seat = state.phase === "discard" ? state.dealer : state.currentTurn;
  const p = state.players[seat];
  return !p.isHuman && !p.sittingOut;
}

export { evaluateHand, isTrump };
