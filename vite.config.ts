import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';

export default defineConfig({
  base: './',
  plugins: [{ enforce: 'pre', ...mdx() }, react({ include: /\.(mdx|tsx?|jsx?)$/ }), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-dom/client'],
        },
      },
    },
  },
});
