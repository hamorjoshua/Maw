# Maw · The Gauntlet

**Spoilers.** This directory is for development. It is excluded from the browser build.

Quotas are within two essence of the maximum reachable with a surviving heart. Reject expeditions with a perfect, damage-free win.

| Set | Cases | Immediate | Two moves | Tactical | First legal | Median handoff | Random finish |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chapter II | 12 | 0 | 0 | 0 | 0 | 10 | 5.6% |
| Independent sample | 24 | 0 | 1 | 1 | 0 | 10 | 5.2% |

The four policy columns count complete wins. The immediate bot subtracts heart lost from essence gained. The two-move bot adds the best next value, gives terminal outcomes priority and replans each turn. The tactical bot penalizes spending the next champion’s preferred chamber before it can recover. The last policy always takes the first legal action. Unless stated otherwise ties follow menu order.

Handoff is the smallest number of optimal opening moves before the immediate bot can finish a win. Breadth-first search combines states with identical futures at each depth. A small cutoff can depend on an unusually good opening. Random finish is the win rate over 100 random legal continuations per case, starting three commands before the end of the saved solution. In variable-length games a continuation may last longer.

The chapter is curated against bots. The independent sample takes the first 24 qualifying, solvable scenarios without filtering on any bot score or cutoff. It took 30 draws. These are challenge-specific distributions. Results cannot estimate human completion rates or the difficulty of arbitrary random boards.

## Reproduce

Use Node 24 from the repository root. The two commands regenerate their respective JSON files. The checksum file records the rules and generator before drawing the independent sample.

```sh
sha256sum --check audit/frozen.sha256
node audit/run.mjs 172902 build
node audit/run.mjs 4191557792 blind
npm test
```

`build.json` has the twelve in-game cases. `blind.json` has the independent ones. Each row contains a scenario, one winning path, a cutoff and the policy outcomes. The field `random` counts wins in 100 runs.
