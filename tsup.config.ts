import { defineConfig } from 'tsup';

const shared = { target: 'es2020', format: ['esm', 'cjs'] as ('esm' | 'cjs')[], dts: true, splitting: false, minify: true, external: ['react', 'react/jsx-runtime', 'react-native', 'vue', '@angular/core'] };
export default defineConfig([
  { ...shared, entry: ['src/index.ts', 'src/vue.ts', 'src/angular.ts', 'src/native.tsx'] },
  { ...shared, entry: ['src/react.tsx', 'src/next.ts'], banner: { js: '"use client";' } },
  { entry: { 'festive-effects': 'src/global.ts' }, format: ['iife'], globalName: 'FestiveEffects', target: 'es2020', minify: true },
]);
