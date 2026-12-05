import { create } from "zustand";
import { chooseAiAction } from "./ai";
import {
  currentPlayerIsHuman,
  initialState,
  needsAi,
  reduce,
  viewSeat,
  type Action,
} from "./engine";
import type { GameState } from "./types";

interface Store extends GameState {
  dispatch: (action: Action) => void;
  stepAi: () => void;
  viewSeat: () => ReturnType<typeof viewSeat>;
  isHumanTurn: () => boolean;
}

export const useEuchre = create<Store>((set, get) => ({
  ...initialState(),
  dispatch: (action) => set((s) => reduce(s, action)),
  stepAi: () => {
    const s = get();
    if (!needsAi(s) && s.phase !== "trick-pause" && s.phase !== "hand-result") return;
    // AI also advances pauses when the current actor is a bot, and auto-continues
    // hand results after a beat when not waiting on a human dealer click.
    if (s.phase === "trick-pause") {
      set(reduce(s, { type: "CLEAR_TRICK" }));
      return;
    }
    if (s.phase === "hand-result") {
      set(reduce(s, { type: "CONTINUE" }));
      return;
    }
    const action = chooseAiAction(s);
    if (action) set(reduce(s, action));
  },
  viewSeat: () => viewSeat(get()),
  isHumanTurn: () => currentPlayerIsHuman(get()),
}));
