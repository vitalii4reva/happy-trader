import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Single-origin in prod (Express serves the build); in dev we proxy API/WS to the server.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3210',
      '/health': 'http://localhost:3210',
      '/ws': { target: 'ws://localhost:3210', ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
});
