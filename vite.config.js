import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import cartaEstatica from './build/cartaEstatica.js';

export default defineConfig(({ mode }) => ({
  plugins: [
    tailwindcss(),
    react(),
    cartaEstatica({ apiBase: loadEnv(mode, __dirname, 'VITE_').VITE_API_BASE_URL }),
  ],
  server: {
    port: 5173,
    host: true,
  },
  resolve: {
    extensions: ['.jsx', '.js', '.tsx', '.ts', '.json'],
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['react-router', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-query': ['@tanstack/react-query'],
        },
      },
    },
  },
}));
