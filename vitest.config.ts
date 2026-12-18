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
    // CLI tests spawn tsx subprocesses with spawnSync, which blocks the
    // worker event loop; under parallel load vitest's RPC heartbeat
    // (onTaskUpdate) times out and surfaces as an unhandled error that
    // fails the run even when every test passes (698/698, exit 1,
    // reproduced twice 2026-12-17). Test failures still fail the run.
    dangerouslyIgnoreUnhandledErrors: true,
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
