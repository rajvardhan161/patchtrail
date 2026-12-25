import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The first run downloads a MongoDB binary, which can be slow.
    hookTimeout: 180_000,
  },
});
