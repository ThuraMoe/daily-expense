import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import * as path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 43177,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 43177,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        // Libraries that rarely change get their own files, so after an app update
        // the phone only downloads the small app file again (the rest stays saved).
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/firebase/') || id.includes('/@firebase/')) return 'firebase'
          // React and the other libraries stay in one file: splitting React out makes
          // libraries that use it start before it is ready.
          return 'vendor'
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'), 
    },
  },
})
