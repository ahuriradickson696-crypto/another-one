import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

/**
 * Local development only (`npm run dev`): serves /api/learn from api/learn.js so AVIU Learn can be
 * used without Vercel. Without Redis variables it keeps data in memory until the dev server stops.
 * On Vercel the same file runs as a serverless function, and this plugin is not used.
 */
function learnApiDev(): Plugin {
  return {
    name: 'aviu-learn-api-dev',
    apply: 'serve',
    configureServer(server) {
      if (!process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL) process.env.LMS_DEV_MEMORY = '1';
      server.middlewares.use('/api/learn', async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        let body: unknown = {};
        try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { body = {}; }
        let mod: { default: (rq: unknown, rs: unknown) => Promise<void> };
        try {
          mod = (await server.ssrLoadModule('/api/learn.js')) as typeof mod;
        } catch (err) {
          server.config.logger.error(String(err));
          res.statusCode = 500; res.end(JSON.stringify({ error: 'Dev API failed to load' }));
          return;
        }
        let status = 200;
        const shim = {
          setHeader: (k: string, v: string) => res.setHeader(k, v),
          status(s: number) { status = s; return shim; },
          json(j: unknown) { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(j)); return shim; },
        };
        await mod.default({ method: req.method, headers: req.headers, body }, shim);
      });
    },
  };
}

// Resolves @/ → src/ for both local and Vercel builds
export default defineConfig({
  plugins: [react(), learnApiDev()],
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
