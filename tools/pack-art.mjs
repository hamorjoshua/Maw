// Optional re-export with ImageMagick 7. No imaging tools are needed to play or build.
import { execFileSync } from 'node:child_process'
import { paintings, tokens } from '../src/atlas.ts'
import { rivals } from '../src/ai.ts'
import { cards } from '../src/rules.ts'
import assert from 'node:assert/strict'

assert.deepEqual(paintings.slice().sort(), Object.keys(cards).sort())
const source = (id) => 'art/masters/' + id + '.webp'
const exportArt = (name, args) =>
  execFileSync('magick', [
    ...args,
    '-strip',
    '-quality',
    '86',
    '-define',
    'webp:method=6',
    'src/art/' + name + '.webp',
  ])

function sheet(name, ids, cols) {
  assert.equal(ids.length, cols * 3)
  const rows = ['-background', 'none', '-gravity', 'center']
  for (let i = 0; i < ids.length; i += cols) {
    rows.push('(')
    for (const id of ids.slice(i, i + cols)) {
      rows.push('(', source(id), '-resize', '236x236', '-extent', '256x256', ')')
    }
    rows.push('+append', ')')
  }
  exportArt(name, [...rows, '-append'])
}
sheet('techniques', paintings, 4)
sheet('banquets', tokens, 3)
exportArt('invitation', [source('invitation'), '-resize', '1200x400'])

// Cell zero of each existing expression sheet is the guest at rest.
assert.equal(rivals.length, 6)
const faces = []
for (let i = 0; i < rivals.length; i += 3) {
  faces.push('(')
  for (const id of rivals.slice(i, i + 3)) {
    faces.push('(', 'src/art/' + id + '.webp', '-crop', '512x512+0+0', '+repage', '-resize', '320x320', ')')
  }
  faces.push('+append', ')')
}
exportArt('guests', [...faces, '-append'])
