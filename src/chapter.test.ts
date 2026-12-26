import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cases } from './content.ts'
import { initial, legal, apply, type State, type Scenario } from './rules.ts'

const chapter = cases.slice(24)

test('chapter and independent sample stay distinct and solvable', () => {
  const rows = (name: string) =>
    (
      JSON.parse(readFileSync(new URL('../audit/' + name + '.json', import.meta.url), 'utf8')) as {
        rows: { c: Scenario; path: number[] }[]
      }
    ).rows
  const shipped = rows('build')
  const audit = rows('blind')
  assert.deepEqual(
    shipped.map((x) => x.c),
    chapter,
  )
  assert.equal(audit.length, 24)
  const all = cases.concat(audit.map((x) => x.c))
  assert.equal(new Set(all.map((x) => JSON.stringify(x))).size, all.length)
  for (const { c, path } of audit) assert.equal(path.reduce(apply, initial(c)).status, 'won')
})

test('no new hunt can meet quota without an escape', () => {
  for (const c of chapter) {
    let layer = [initial(c)]
    for (let i = 0; i < 12; i++) {
      const next = new Map<string, State>()
      for (const s of layer)
        for (const a of legal(s)) {
          const u = apply(s, a)
          if (u.heart !== c.heart) continue
          assert.notEqual(u.status, 'won')
          if (u.status === 'live') next.set(u.power + ':' + u.essence, u)
        }
      layer = [...next.values()]
    }
  }
})
