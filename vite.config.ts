import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'The King’s Portion',
      shortName: 'Maw',
      description: 'You divide the feast. Your rival chooses a platter before you eat.',
      bar: '#843f37',
      paper: '#faf9f5',
    }),
  ],
})
