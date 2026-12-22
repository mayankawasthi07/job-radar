import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    federation({
      name: 'jobFeed',
      filename: 'remoteEntry.js',
      exposes: {
        './JobFeedBoard': './src/JobFeedBoard.tsx',
      },
      shared: ['react', 'react-dom'],
    }),
  ],
  server: {
    port: 4002,
    strictPort: true,
    cors: true,
  },
  preview: {
    port: 4002,
    strictPort: true,
    cors: true,
  },
  build: {
    modulePreload: false,
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
});
