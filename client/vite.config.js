import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site calls its own address at /api. On Vercel, vercel.json sends that to the server.
const proxy = {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    proxy,
  },
  preview: { proxy },
});
