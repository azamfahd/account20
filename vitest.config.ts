import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// UI tests (React Testing Library) run here. Pure logic tests stay on `tsx --test`.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/ui/setup.ts'],
    include: ['tests/ui/**/*.test.tsx'],
    testTimeout: 20000,
  },
});
