import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), cloudflare({ viteEnvironment: { name: 'ssr' } }), tanstackStart(), viteReact()],
  ssr: {
    // Astryx ships ESM with CSS-free runtime; bundle it so 'use client' modules resolve cleanly.
    noExternal: ['@astryxdesign/core', '@astryxdesign/theme-neutral'],
  },
})
