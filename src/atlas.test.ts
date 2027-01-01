import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { paintings, tokens } from './atlas.ts'
import { cards } from './rules.ts'
import { rivals } from './ai.ts'

// Check the packed assets without requiring ImageMagick to play or run tests.
function transparentSize(file: string) {
  const webp = readFileSync(new URL(file + '.webp', import.meta.url))
  assert.equal(webp.toString('ascii', 8, 16), 'WEBPVP8X')
  assert.ok(webp[20]! & 0x10, file + ' needs an alpha channel')
  return [webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1]
}

test('each technique and banquet token has a dedicated master and a transparent 256px cell', () => {
  assert.deepEqual(paintings.slice().sort(), Object.keys(cards).sort())
  assert.equal(new Set([...paintings, ...tokens]).size, 21)
  for (const name of [...paintings, ...tokens]) {
    const size = transparentSize('../art/masters/' + name)
    assert.ok(Math.min(...size) >= 1024, name)
  }
  assert.deepEqual(transparentSize('art/techniques'), [4 * 256, 3 * 256])
  assert.deepEqual(transparentSize('art/banquets'), [3 * 256, 3 * 256])
})

test('both invitation sizes and the six-guest sheet retain their intended framing', () => {
  function size(file: string) {
    const webp = readFileSync(new URL(file + '.webp', import.meta.url))
    assert.equal(webp.toString('ascii', 8, 16), 'WEBPVP8 ')
    return [webp.readUInt16LE(26) & 0x3fff, webp.readUInt16LE(28) & 0x3fff]
  }
  assert.deepEqual(size('../art/masters/invitation'), [2172, 724])
  assert.deepEqual(size('art/invitation'), [1200, 400])
  assert.equal(rivals.length, 6)
  assert.deepEqual(size('art/guests'), [3 * 320, 2 * 320])
})
