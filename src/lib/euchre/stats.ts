const KEY = "proxyeuchre.stats.v1";
const VERSION = 1;

export interface Stats {
  version: number;
  gamesPlayed: number;
  gamesWon: number;
  euchres: number;
  euchred: number;
  loners: number;
  marches: number;
}

const defaults: Stats = {
  version: VERSION,
  gamesPlayed: 0,
  gamesWon: 0,
  euchres: 0,
  euchred: 0,
  loners: 0,
  marches: 0,
};

function migrate(raw: Partial<Stats> & { version?: number }): Stats {
  return { ...defaults, ...raw, version: VERSION };
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    return migrate(JSON.parse(raw) as Partial<Stats>);
  } catch {
    return { ...defaults };
  }
}

export function saveStats(stats: Stats): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* private mode / quota */
  }
}

export function recordGame(
  stats: Stats,
  result: {
    won: boolean;
    euchres: number;
    euchred: number;
    loners: number;
    marches: number;
  },
): Stats {
  const next: Stats = {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + (result.won ? 1 : 0),
    euchres: stats.euchres + result.euchres,
    euchred: stats.euchred + result.euchred,
    loners: stats.loners + result.loners,
    marches: stats.marches + result.marches,
  };
  saveStats(next);
  return next;
}
