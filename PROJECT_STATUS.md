# Proxy Euchre project handoff

This standalone repository starts from `tdotlab/my-euchre` branch `proxy-euchre-rewrite` at `6a050211e92c4322f5dd3f39025c90ad105c7fcf`. See `ATTRIBUTION.md` for history and provenance. The old fork and its deployment were not modified as part of the migration; this repository has not been connected to a host. The previous branch's handoff described `euchre.proxypoker.lol` as deployed through Render and Cloudflare; its current deployment configuration has not been checked.

## Architecture

React and TypeScript with Vite and Zustand. A static browser application: local rules engine, heuristic opponents, solo and four-player hotseat. No online multiplayer or server-side game state. Statistics are stored per browser origin.

- `src/lib/euchre/engine.ts`: game state and transitions.
- `src/lib/euchre/rules.ts`: card rules and scoring.
- `src/lib/euchre/ai.ts`: local opponent decisions.
- `src/lib/euchre/*.test.ts`: rules, regression and game simulation tests.
- `src/components/euchre/`: table, card rendering, tutorial and title screen.
- `src/styles.css`: responsive visual system.

Use `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, and `npm run dev`. Static build output is `dist/`.

## Product and visual direction

Preserve the warm-paper editorial shell, moss and clay accents, lake-blue rectangular table, score slips, geometric card backs and readable tutorial. The game is intentionally restrained and works without accounts or paid services. Its bots are local heuristics, not learned agents.

## Remaining work

A full accessibility review, complete desktop/mobile solo and hotseat playthroughs, and online multiplayer (if desired) are separate work. Current social metadata references `euchre.proxypoker.lol`; review before deploying under a different URL. Check the current hosting connection before switching any live deployment.
