import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development the browser calls /api on the Vite server, which forwards
    // to Express. That avoids CORS issues and hard-coded API URLs.
    proxy: { '/api': 'http://localhost:5000' },
    // Allow importing ../shared (validation rules shared with the API).
    fs: { allow: ['..'] },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
});
