# Emberdeck Descent — a roguelike deckbuilder in the Ashen Spire

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arnoldswingtaiger/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arnoldswingtaiger/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder that plays offline in a desktop browser from static files. Built for the [make.fun "Make the best roguelike deckbuilder game" bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## The game

You are the cinder-keeper, climbing the Ashen Spire: fifteen floors of branching rooms — fights, elites, campfires, shops, treasure chests and stranger things — with the Pyre Titan waiting at the summit. Every road ends there, one way or the other: kill it and the run is won, fall on the way and the run ends where you stand.

- **A deck that grows as you climb** — start with 10 cards, draft 1 of 3 after every fight (28 original cards: attacks, skills and powers, commons to rares, each with a stronger "+" upgrade), buy and cut cards at the Ash Peddler's shop, forge upgrades at campfires.
- **Enemies with readable intents** — the badge above each foe is exactly what it does next turn (⚔ attack for a stated number, ⛨ defend, ▲ buff, ☠ curse), so every hand is a plan: race the damage, Block through it, or Weak/Vulnerable your way around it.
- **Energy, piles and statuses** — 3 energy a turn, a 5-card hand, draw pile and discard pile on screen (the discard shuffles back into the deck), plus Block, Burn, Weak, Vulnerable, Strength and Plating.
- **Relics and routes** — elites and treasure guard 8 relics that bend the rules; the map is a route-planning decision (safe campfire, greedy elite, or the shop your gold is burning for).
- **Seeded runs** — the whole spire (map, encounters, drafts) comes from one seed, so no two climbs or decks are alike.

## Controls

- **Mouse:** click a glowing room to climb; click a card to play it (click an enemy to aim); END TURN when your plan is spent.
- **Keyboard:** `1`–`9` play cards · `←`/`→` pick target or room · `Enter` confirm · `E` end turn · `D` view deck · `H` help · `M` mute · `Esc` close.

All art is drawn in code (CSS card frames, inline SVG silhouettes) and all sound is synthesised with WebAudio — no assets, no network requests, no libraries.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step: `game/index.html` plus its ES modules under `game/src/`. Screenshot poses are deterministic, e.g. `?shot=combat&seed=7` (see `shots.json`).

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` split by job: `cards` the card pool and relics, `enemies` intents and encounters, `mapgen` the branching spire, `render` card/enemy drawing, `audio` synthesised sound, `rng` seeded randomness, `main` the run and combat state machine)
- `screenshots/` — four real renders of the game (mid-fight with deck, hand, energy and intents; the room map mid-climb; an elite's card draft; the victory tally)
- `main.ts` — the Node 22 entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — tiny static server for local play
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit, unchanged

## License

MIT — see [LICENSE](LICENSE).
