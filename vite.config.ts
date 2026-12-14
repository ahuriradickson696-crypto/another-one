import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Resolves @/ → src/ for both local and Vercel builds
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    // Every page is bundled up front (no lazy loading), so the app file is large by design.
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // React and the icon set rarely change: keep them in their own file so returning
        // visitors reuse the cached copy after a site update.
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
