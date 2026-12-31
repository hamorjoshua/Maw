// A portable file for playtesting. The normal Vite build remains the installable PWA.
import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const result = await build({
  logLevel: 'error',
  define: { 'import.meta.env.PROD': 'false' },
  build: { write: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER, modulePreload: false },
})
const { output } = Array.isArray(result) ? result[0] : result
const scripts = output.filter((asset) => asset.type === 'chunk')
assert.equal(scripts.length, 1, 'The portable version needs a single bundle.')
const html = output.find((asset) => asset.fileName === 'index.html').source
const style = output.find((asset) => asset.fileName.endsWith('.css')).source
const icon = readFileSync('public/icon-192.png').toString('base64')
const licenses = ['cinzel', 'dm-sans']
  .map((name) => readFileSync('src/fonts/' + name + '-OFL.txt', 'utf8'))
  .join('\n')
const standalone = html
  .replace(/<link [^>]*>\s*/g, '')
  .replace(
    /<script [^>]*src="[^"]+"[^>]*><\/script>/,
    () =>
      '<link rel="icon" href="data:image/png;base64,' +
      icon +
      '">' +
      '<style>' +
      style +
      '</style>\n<script type="module">' +
      scripts[0].code.replaceAll('</script', '<\\/script') +
      '</script>',
  )
  .replace('</body>', () => '<!-- Font licenses\n' + licenses + ' -->\n</body>')
assert.doesNotMatch(standalone, /(?:href|src)="\.\/|url\(\.\//)
assert.match(standalone, /data:image\/webp;base64/)
writeFileSync(process.argv[2] ?? 'Maw.html', standalone)
