import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.proof.test.ts'],
      environment: 'node',
      fileParallelism: false,
      sequence: { concurrent: false },
    },
  }),
);
