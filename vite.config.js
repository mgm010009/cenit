import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Rutas relativas: funciona en cualquier carpeta de GitHub Pages sin saber el nombre del repositorio.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5280, strictPort: true },
  preview: { port: 5281, strictPort: true },
});
