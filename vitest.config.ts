import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
      // Real proofs need the downloaded parameters and Octez; run them with pnpm test:proofs.
      exclude: [...configDefaults.exclude, 'src/**/*.proof.test.ts'],
      environment: 'jsdom',
      restoreMocks: true,
      setupFiles: ['./src/test-setup.ts'],
    },
  }),
);
