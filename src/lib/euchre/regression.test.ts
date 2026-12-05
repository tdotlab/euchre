import assert from "node:assert/strict";
import test from "node:test";
import { chooseAiAction } from "./ai";
import { makeCard } from "./deck";
import { currentPlayerIsHuman, handIsHidden, initialState, needsAi, reduce } from "./engine";
import type { GameState } from "./types";

function game(mode: "solo" | "hotseat"): GameState {
  return reduce(initialState(), { type: "NEW_GAME", playerName: "T", team: "good", difficulty: "sharp", mode });
}

test("dealer can discard even when sitting out of a partner's loner", () => {
  for (const mode of ["solo", "hotseat"] as const) {
    let state = game(mode);
    state = reduce(state, {type:"PASS"});
    state = reduce(state, {type:"ORDER_UP", alone:true});
    assert.equal(state.phase, "discard");
    if (state.awaitingReveal) state = reduce(state, {type:"REVEAL"});
    assert.equal(mode === "solo" ? needsAi(state) : currentPlayerIsHuman(state), true);
    state = reduce(state, {type:"DISCARD", cardId:state.players[state.dealer].hand[0]!.id});
    assert.equal(state.phase, "playing");
    assert.equal(state.players[state.dealer].sittingOut, true);
  }
});

test("alone selection resets when bidder passes", () => {
  let state = game("hotseat");
  state = reduce(state, {type:"SET_ALONE", value:true});
  state = reduce(state, {type:"PASS"});
  assert.equal(state.aloneIntent, false);
});

test("sharp dealer discards low off-suit card rather than a king", () => {
  let state = game("solo");
  const cards = [["K","clubs"],["9","spades"],["J","hearts"],["J","diamonds"],["A","hearts"],["A","diamonds"]] as const;
  state = {...state, phase:"discard", trump:"hearts", players:state.players.map((p,i)=> i===state.dealer ? {...p,hand:cards.map(([r,s])=>makeCard(r,s))} : p) as GameState["players"]};
  assert.deepEqual(chooseAiAction(state), {type:"DISCARD",cardId:"9-spades"});
});

test("hotseat hides the next player's hand during the trick pause", () => {
  const state = game("hotseat");
  assert.equal(handIsHidden({...state, awaitingReveal:false, phase:"trick-pause"}), true);
  assert.equal(handIsHidden({...state, awaitingReveal:false, phase:"playing"}), false);
  assert.equal(handIsHidden({...state, mode:"solo", awaitingReveal:false, phase:"trick-pause"}), false);
});
