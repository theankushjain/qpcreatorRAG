import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  optimizeDeps: {
    exclude: ['lucide-react', 'pdfkit'],
    include: [
      'base64-js',
      'unicode-trie',
      'react',
      'react-dom',
      'firebase/app',
      'firebase/auth',
      'firebase/firestore'
    ],
    esbuildOptions: {
      loader: {
        '.js': 'js'
      }
    }
  },
  define: {
    global: 'window',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          'vendor-ui': ['lucide-react'],
          'vendor-pdf': ['html2pdf.js', 'docx', 'xlsx'],
        }
      },
      plugins: [
        {
          name: 'polyfill-node-modules',
          resolveId(source) {
            if (source === 'fs' || source === 'events' ||
                source === 'base64-js' || source === 'unicode-trie') {
              return {
                id: source,
                external: true,
                moduleSideEffects: false
              }
            }
            return null
          }
        }
      ]
    },
    chunkSizeWarningLimit: 1000,
    sourcemap: false
  },
});
