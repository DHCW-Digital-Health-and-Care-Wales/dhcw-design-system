import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const fromHere = (to: string) => path.resolve(import.meta.dirname, to);

export default defineConfig({
  plugins: [react()],
  root: import.meta.dirname,
  // The design system's logos and fonts.
  publicDir: fromHere('../../../preview/assets'),
  resolve: {
    alias: {
      // The code in this repository, so the demo always shows the latest.
      '@dhcw/design-system-react': fromHere('../src/index.ts'),
      'dhcw-design-system/dist': fromHere('../../../preview/dist'),
    },
  },
  server: { port: 5117, strictPort: true, fs: { allow: [fromHere('../../..')] } },
  build: { outDir: fromHere('../demo-dist'), emptyOutDir: true },
});
