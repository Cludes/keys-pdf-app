import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base so the built app can be served from any path, or straight off a USB stick.
  base: './',
  server: { host: true, port: 5173 },
});
