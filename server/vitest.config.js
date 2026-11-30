import { defineConfig } from 'vitest/config'

// cada ficheiro de teste usa uma base de dados MongoDB temporária em memória
export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    hookTimeout: 60000,
    testTimeout: 20000,
  },
})
