import { defineConfig } from 'vitest/config';
export default defineConfig({
  resolve: { alias: { 'react-native': 'react-native-web' } },
  test: { environment: 'jsdom', environmentOptions: { jsdom: { url: 'http://localhost/' } }, setupFiles: ['test/setup.ts'] },
});
