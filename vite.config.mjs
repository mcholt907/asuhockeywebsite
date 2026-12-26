import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  build: {
    // Keep output at build/ so server.js (lines 277, 286, 292, 296) and
    // scripts/prerender.js (line 15) keep working unchanged.
    outDir: 'build',
    sourcemap: true,
    // Browsers with native light-dark(). For older targets Vite rewrites it in
    // a way that ignores .appearance-dark (src/styles/tokens.css).
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Cache telemetry separately without delaying startup error tracking.
            { name: 'sentry', test: /node_modules[\\/]@sentry[\\/]/ },
          ],
        },
      },
    },
  },
});
