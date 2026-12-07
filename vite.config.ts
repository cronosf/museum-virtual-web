import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Las imágenes del museo nunca se incrustan en el JS: así se cachean por separado.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1000 },
});
