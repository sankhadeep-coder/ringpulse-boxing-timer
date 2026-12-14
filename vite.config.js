import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base works both on GitHub Pages (/repo-name/) and Capacitor Android (/)
export default defineConfig({
  base: './',
  plugins: [react()],
});
