# Maw

The Living Dungeon

Feed a living dungeon. Lure twelve visitors through its chambers and keep its heart beating.

## Playing

### Keep the heart alive

Face all twelve visitors with at least one heart point left and enough essence to meet the quota. You can spend heart to let a dangerous visitor escape.

### Choose one chamber

Rangers are weak to Briars, Knights to the Furnace and Seers to the Mirror. A weakness adds two power. In the same order, their armor resists Furnace, Mirror and Briars by one. The other match is neutral.

### Feast or escape

Match guard to gain two essence. Each point above guard adds one more. Fall short and lose the difference from your heart instead. Champions at 4, 8 and 12 double either outcome.

The chosen chamber loses three power, down to one. The other two recover one each, up to six. This happens even on escape.

Start with **Guided game** for a complete worked example. **Practice endings** gives you two shorter positions with undo. **Choose a case** opens 36 challenges with separate saves. Challenge moves commit immediately and cannot be undone. Retrying keeps earlier wins.

The game records progress under `maw:edition-v` in the current browser. If storage is blocked, progress lasts for the open tab. **Playtest record** exports up to 100 ended or restarted attempts as Edition V JSON, including any optional ratings. Guided and practice games stay out of the export. Nothing is sent to a server.

## The Gauntlet

The chamber rows show the power you will have next if you use or rest that chamber. Watch the visitor queue for the next champion. Every new expedition requires at least one escape.

The casebook recommends twelve introductory cases, then twelve new challenges numbered 25–36. **More cases** keeps the rest of the original puzzles. Existing challenge numbers, saved moves, ratings and wins carry forward.

[Balance trials and reproduction instructions](audit/README.md) include solutions. To share a first playtest, send only the game.

## Running it

Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs what the build needs |
| `npm run dev` | Serves the game while it is being worked on, without the offline parts |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run preview` | Serves that build, offline parts included |

Anything merged into `main` is tested, built and published at <https://hamorjoshua.github.io/Maw/>.

## Checking a build

1. Serve the production build with `npm run preview` and open it on localhost. Service workers also work over HTTPS. Wait for the first installation.
2. Start the guide, reload partway through and complete it. Try undo in practice. A practice win should leave the challenge count unchanged.
