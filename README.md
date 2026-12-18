# kilnheart-card-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/duborui117-jpg/kilnheart-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/duborui117-jpg/kilnheart-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**KILNHEART — a porcelain card duel.** 48 generated vessels, 4 glazes, 3 rivals, hint search. Your rival lays one face-up vessel on each of the kiln's three shelves and declares intent; you answer shelf by shelf, spending Heat, chaining Pair / Run / Flush / Trio / Prismatic combos, and riding the kiln from 900° to 1300° — where the lowest vessel cracks. Beat Pell the Apprentice, Master Wen and The Kilnheart across three firings, choosing a relic boon after each win.

- Four glazes with colour + shape: Cobalt (drop), Celadon (leaf), Iron (flame), Ash (moon); counter wheel Cobalt > Iron > Ash > Celadon > Cobalt.
- 48-card generated deck: 4 glazes × values 1–9 vessel cards with SVG art, plus 12 named masterpieces with firing effects (draw, Ward, mend, crack, Heat).
- Face-up rival intent, live per-shelf preview, brute-force hint search, kiln log, mood glaze, temperature track.
- Keyboard and mouse: 1–7 pick, Q/W/E place, Enter fire, H hint, U undo; click and drag also work. Soft ceramic WebAudio, mutable.
- Pure static files, no network requests, no external assets.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand it in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
