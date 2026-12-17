import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const TSX = path.join(REPO, 'node_modules/.bin/tsx');
const CLI = path.join(REPO, 'src/cli.ts');

function run(args: string[], cwd: string) {
  const result = spawnSync(TSX, [CLI, ...args], { cwd, encoding: 'utf-8' });
  if (result.status !== 0) {
    throw new Error(`${args.join(' ')} failed (${result.status})\n${result.stdout}\n${result.stderr}`);
  }
  return result;
}

describe('no-tailwind block add warning', () => {
  it('realtime-chart renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-realtime-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'realtime-chart'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: realtime-chart renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/RealtimeChartBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-sm-grid-cols-4');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('metric-stats renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-metric-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'metric-stats'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: metric-stats renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/MetricStatsBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-grid-cols-1');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('interactive-slider renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-slider-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'interactive-slider'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: interactive-slider renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/SliderShowcaseBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-lg-grid-cols-12');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('pricing-table renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-pricing-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'pricing-table'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: pricing-table renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/PricingPlanBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-md-grid-cols-3');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('file-explorer renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-file-explorer-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'file-explorer'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: file-explorer renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/FileExplorerBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-md-flex-row');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('interactive-chat renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-chat-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'interactive-chat'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: interactive-chat renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/InteractiveChatBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-h-480px');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('card-list renders with atom CSS only in a no-Tailwind project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-card-list-'));
    try {
      run(['init', '--no-browser', '--no-tailwind'], dir);
      const add = run(['add', 'card-list'], dir);
      expect(add.stdout).toContain('No-Tailwind mode: card-list renders with atom CSS only');
      expect(add.stdout).not.toContain('still uses Tailwind utilities');
      const block = fs.readFileSync(
        path.join(dir, 'components/blocks/CardListBlock.tsx'),
        'utf-8',
      );
      expect(block).toContain('atom-u-lg-grid-cols-4');
      expect(block).not.toMatch(/className="[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-xs)\b/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
