import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  base: './', plugins:[vue()],
  build:{ outDir:'docs', chunkSizeWarningLimit:1700, rollupOptions:{output:{manualChunks:{phaser:['phaser'],vue:['vue']}}} }
})
