# Proxy Euchre

No bullshit euchre. Four at the table — you plus three local opponents, or pass one device around four humans.

Proxy Euchre is the Euchre companion to [Proxy Poker](https://proxypoker.lol). It uses a local rules-based opponent: no model calls, API key, account, database, or server-side game state.

## Play locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

The development server prints the local URL. For a production build:

```bash
npm run build
npm run preview
```

The generated site is in `dist/` and can be hosted as a static site.

## What is included

- Standard 24-card Euchre deck and bower rules
- Stuck-dealer bidding
- Going alone
- Local Easy, Parlor, and Sharp opponents
- Pass-the-device play for four humans
- Local, device-only statistics

## Project structure

- `src/lib/euchre/` — deck, rules, game engine, local opponent, state, and statistics
- `src/components/euchre/` — table and tutorial interface
- `src/styles.css` — Proxy visual system
- `public/` — share images and favicon

## History and attribution

Proxy Euchre grew out of a fork of Daniel Noon's [`socketeuchre`](https://github.com/danielnoo/socketeuchre). The current application is a substantial rewrite with a different architecture. This standalone repository starts from the rewritten tree, not the original fork's history; the earlier version and history remain available in [my-euchre](https://github.com/tdotlab/my-euchre). See [ATTRIBUTION.md](ATTRIBUTION.md) for provenance and licensing notes.
