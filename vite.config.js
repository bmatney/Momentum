import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The installable web version (npm run build:web) is served from this base path.
const WEB_APP_BASE = '/Momentum/play/';

// The web app manifest and install icons are only needed by the web version. Keep them in
// web-public/ and add them to the web build only, so the iOS and Android apps don't ship them.
function webAppFiles() {
  let isWebApp = false;
  let isBuild = false;
  let outDir = '';
  return {
    name: 'momentum-web-app-files',
    configResolved(config) {
      isWebApp = config.base === WEB_APP_BASE;
      isBuild = config.command === 'build';
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      if (isWebApp) return html;
      return html.replace(/\n\s*<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>/g, '');
    },
    closeBundle() {
      if (isBuild && isWebApp) cpSync(resolve(import.meta.dirname, 'web-public'), outDir, { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), webAppFiles()],
  build: {
    // Oldest engines supported: iOS Safari 15.0 and Android WebView 91 (tested on Android 10).
    // Keep in sync with the es-x lint rule in eslint.config.js.
    target: ['safari15', 'chrome91'],
    sourcemap: false,
  },
});
