import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Oldest engines supported: iOS Safari 15.0 and Android WebView 91 (tested on Android 10).
    // Keep in sync with the es-x lint rule in eslint.config.js.
    target: ['safari15', 'chrome91'],
    sourcemap: false,
  },
});
