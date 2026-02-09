import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuration de Vite (le serveur de développement)
export default defineConfig({
  plugins: [react()],  // Utiliser React
  server: {
    host: '0.0.0.0',   // Écouter sur toutes les interfaces réseau
    port: 3000,        // PORT DU FRONTEND : 3000
    proxy: {
      '/api': {
        // Si on appelle /api/...
        // Rediriger vers http://localhost:5000/api/...
        // (Notre backend Flask)
        target: 'http://localhost:5000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})