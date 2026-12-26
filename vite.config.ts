import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'The Living Dungeon',
      shortName: 'Maw',
      description: 'Run a dungeon that feeds on its visitors.',
      bar: '#742e27',
      paper: '#f6ebd9',
    }),
  ],
})
