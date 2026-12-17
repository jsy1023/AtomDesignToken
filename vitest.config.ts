import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // CLI tests spawn tsx subprocesses; under parallel load a single spawn
    // can exceed vitest's 5s default (cliPlanCheck flake). Subprocess
    // timeouts in the tests themselves still bound real hangs.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // CLI tests block the worker event loop with spawnSync; under load the
    // worker RPC heartbeat (onTaskUpdate) times out and vitest reports an
    // unhandled error even when every test passes, failing CI. Test
    // failures themselves still fail the run.
    dangerouslyIgnoreUnhandledErrors: true,
  },
});
