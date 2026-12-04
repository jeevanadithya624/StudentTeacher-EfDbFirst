import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build` writes the React app into the API's wwwroot so IIS Express serves it at "/".
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../Api/wwwroot', emptyOutDir: true },
  server: { port: 5173, proxy: { '/api': 'http://localhost:5080' } }
});
