import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'

export default defineConfig({
  plugins: [
    frame({
      name: 'Maw · The King’s Portion',
      shortName: 'Maw',
      description: 'You divide the feast. Your rival chooses a platter before you eat.',
      bar: '#180f0b',
      paper: '#26140c',
    }),
  ],
})
