import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      // ligação do chat em tempo real (WebSocket)
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
  // testes com Vitest num browser simulado (jsdom); globals ativa a limpeza automática do Testing Library
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
