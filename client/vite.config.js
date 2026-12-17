import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5050',
        changeOrigin: true
      }
    }
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('html5-qrcode')) return 'vendor-qr-scanner';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('axios') || id.includes('canvas-confetti')) return 'vendor-utils';
          if (
            id.includes('react-dom') ||
            id.includes('react-router') ||
            id.includes('@remix-run') ||
            /[\\/]react[\\/]/.test(id)
          ) {
            return 'vendor-react';
          }
          return 'vendor-misc';
        }
      }
    }
  }
});
