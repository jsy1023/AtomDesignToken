import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TSX_ENTRY, TSC_ENTRY, runEsbuild } from './helpers/runCli';

const REPO = process.cwd();
const CLI = path.join(REPO, 'src/cli.ts');

function run(command: string, args: string[], cwd: string, env: Record<string, string> = {}) {
  const result = spawnSync(process.execPath, [command, ...args], {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (${result.status})\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result;
}

describe('no-tailwind dogfood app', () => {
  it('init --no-tailwind + add + app compiles with atom CSS only', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-dogfood-'));
    try {
      const init = run(TSX_ENTRY, [CLI, 'init', '--no-browser', '--no-tailwind'], dir);
      expect(init.stdout).toContain('No-Tailwind mode');
      expect(init.stdout).not.toContain('install tailwindcss');

      const components = [
        'button',
        'input',
        'card',
        'badge',
        'tabs',
        'bottom-nav',
        'sheet',
        'switch',
        'checkbox',
        'select',
        'textarea',
        'date-picker',
        'dropdown-menu',
        'stepper',
        'rating',
        'toggle-group',
        'combobox',
      ];
      const add = run(TSX_ENTRY, [CLI, 'add', ...components], dir);
      expect(add.stdout.match(/renders with atom CSS only/g)).toHaveLength(components.length);
      expect(add.stdout).not.toContain('still uses Tailwind utilities');

      const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
      expect(manifest.styling.tailwind).toBe(false);
      expect(
        manifest.components.filter((component: { installed: boolean }) => component.installed),
      ).toHaveLength(components.length);

      fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'src/App.tsx'),
        `
import React, { useState } from 'react';
import {
  Badge, BottomNav, Button, Card, Checkbox, Combobox, DatePicker,
  DropdownMenu, Input, Rating, Select, Sheet, Stepper, Switch, Tabs,
  TabsList, TabsTrigger, Textarea, ToggleGroup,
} from '../components/ui';

export function App() {
  const [tab, setTab] = useState('all');
  const [checked, setChecked] = useState(true);
  const [rating, setRating] = useState(4);
  const [toggle, setToggle] = useState('day');
  const [nav, setNav] = useState('today');
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <main className="dogfood-shell">
      <Card>
        <Badge variant="success">Atom CSS</Badge>
        <h1>AtomSystem dogfood</h1>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">전체</TabsTrigger>
            <TabsTrigger value="doing">진행 중</TabsTrigger>
          </TabsList>
        </Tabs>
        <Input placeholder="이메일을 입력하세요" />
        <Textarea placeholder="메모를 입력하세요" />
        <Select options={[{ value: 'a', label: '옵션 A' }]} />
        <Combobox options={[{ value: 'seoul', label: '서울' }]} placeholder="도시 검색" />
        <DatePicker label="날짜" />
        <Checkbox label="매일 반복" checked={checked} onChange={() => setChecked(!checked)} />
        <Switch checked={checked} onCheckedChange={setChecked} />
        <Stepper steps={['접수', '진행', '완료']} current={1} />
        <Rating value={rating} onChange={setRating} />
        <ToggleGroup
          options={[{ value: 'day', label: '일간' }, { value: 'week', label: '주간' }]}
          value={toggle}
          onChange={setToggle}
        />
        <DropdownMenu
          trigger={<Button variant="secondary" componentType="outline">메뉴</Button>}
          items={[{ id: 'edit', label: '수정' }]}
        />
        <Button variant="primary" onClick={() => setSheetOpen(true)}>저장하기</Button>
      </Card>
      <Sheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)} title="확인">
        <p>atom CSS만으로 렌더링됩니다.</p>
        <Button variant="primary" onClick={() => setSheetOpen(false)}>닫기</Button>
      </Sheet>
      <BottomNav
        items={[{ id: 'today', label: '오늘' }, { id: 'stats', label: '통계' }]}
        value={nav}
        onValueChange={setNav}
      />
    </main>
  );
}
`,
      );
      fs.writeFileSync(
        path.join(dir, 'src/main.tsx'),
        `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './globals.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
`,
      );
      fs.writeFileSync(
        path.join(dir, 'src/globals.css'),
        `
@import "../css/atom-ui.css";

body {
  margin: 0;
  background: var(--atom-bg-primary);
  color: var(--atom-text-primary);
  font-family: var(--atom-font-sans);
}

.dogfood-shell {
  box-sizing: border-box;
  max-width: var(--atom-container-md);
  margin: 0 auto;
  padding: var(--atom-space-6) var(--atom-space-4) var(--atom-space-16);
}
`,
      );
      fs.writeFileSync(
        path.join(dir, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            target: 'ES2020',
            lib: ['ES2020', 'DOM', 'DOM.Iterable'],
            module: 'ESNext',
            moduleResolution: 'Bundler',
            jsx: 'react-jsx',
            strict: true,
            skipLibCheck: true,
            noEmit: true,
            baseUrl: '.',
            paths: {
              react: [path.join(REPO, 'node_modules/@types/react')],
              'react-dom': [path.join(REPO, 'node_modules/@types/react-dom')],
              'react-dom/client': [path.join(REPO, 'node_modules/@types/react-dom/client')],
              'react/jsx-runtime': [path.join(REPO, 'node_modules/@types/react/jsx-runtime')],
            },
          },
          include: ['src', 'components/ui'],
        }),
      );

      // esbuild's bin is a native binary after postinstall, so it cannot
      // go through run() (node <entry>) like tsx/tsc — runEsbuild spawns
      // it correctly in both shim and native states.
      const js = runEsbuild(
        [
          'src/main.tsx',
          '--bundle',
          '--platform=browser',
          '--format=iife',
          '--jsx=automatic',
          '--outfile=dist/app.js',
        ],
        { cwd: dir, env: { ...process.env, NODE_PATH: path.join(REPO, 'node_modules') } },
      );
      if (js.status !== 0) throw new Error(`esbuild app.js failed (${js.status})\n${js.stdout}\n${js.stderr}`);
      const css = runEsbuild(['src/globals.css', '--bundle', '--outfile=dist/app.css'], { cwd: dir });
      if (css.status !== 0) throw new Error(`esbuild app.css failed (${css.status})\n${css.stdout}\n${css.stderr}`);
      expect(`${js.stderr}\n${css.stderr}`).not.toContain('css-syntax-error');
      run(TSC_ENTRY, ['--noEmit', '-p', 'tsconfig.json'], dir);

      expect(fs.statSync(path.join(dir, 'dist/app.js')).size).toBeGreaterThan(0);
      expect(fs.statSync(path.join(dir, 'dist/app.css')).size).toBeGreaterThan(0);

      const copiedSources = [
        fs.readFileSync(path.join(dir, 'src/App.tsx'), 'utf-8'),
        fs.readFileSync(path.join(dir, 'src/globals.css'), 'utf-8'),
        fs.readFileSync(path.join(dir, 'css/atom-ui.css'), 'utf-8'),
        ...fs
          .readdirSync(path.join(dir, 'components/ui'))
          .map((file) => fs.readFileSync(path.join(dir, 'components/ui', file), 'utf-8')),
      ].join('\n');
      expect(copiedSources).not.toMatch(/@import\s+["']tailwindcss|from\s+["']tailwindcss|@tailwind\b/);
      // Regression: YAML inline comments after quoted hex colors used to leak
      // into theme values and produce invalid CSS such as `#0070d5" # comment`.
      expect(copiedSources).not.toMatch(/#[0-9a-fA-F]{3,8}"\s+#/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);
});
