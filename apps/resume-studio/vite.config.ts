import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    federation({
      name: 'resumeStudio',
      filename: 'remoteEntry.js',
      exposes: {
        './ResumeStudioWidget': './src/ResumeStudioWidget.tsx',
        './AtsTweakDrawer': './src/AtsTweakDrawer.tsx',
      },
      shared: ['react', 'react-dom'],
    }),
  ],
  server: {
    port: 4001,
    strictPort: true,
    cors: true,
  },
  preview: {
    port: 4001,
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
