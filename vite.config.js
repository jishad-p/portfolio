import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const page = (name) => resolve(import.meta.dirname, name);

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    // three.js is one large module; the default 500 kB warning is noise here.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      input: {
        index: page('index.html'),
        layers: page('layers/index.html'),
        showroom: page('showroom/index.html'),
        route: page('route/index.html'),
        // The chosen direction: one request traced through the stack.
        trace: page('trace/index.html'),
        // Animated mockups of four more design directions.
        listing: page('mockups/listing/index.html'),
        wall: page('mockups/wall/index.html'),
        keys: page('mockups/keys/index.html'),
        mockIndex: page('mockups/index/index.html'),
      },
    },
  },
});
