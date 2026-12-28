import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadProjectRegistry, saveProjectRegistry, submitComponentSpec } from '../lib/services/studioRegistryServer';
import { validateSubmissionSpec } from '../lib/services/componentScaffold';
import { runDoctor } from '../lib/services/doctor';
import { componentModuleCollisions, installUiComponent } from '../src/commands/add';

const tempDirs: string[] = [];
function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-module-collision-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  return dir;
}
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

const specFor = (id: string) => ({
  id,
  name: `${id} component`,
  category: 'Feedback',
  description: '테스트 컴포넌트',
  types: [{ id: 'soft', name: 'Soft', whenToUse: '상품 카드' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary-subtle', textColor: '--atom-color-primary' },
    },
  ],
});

describe('component file basename collisions with sibling modules', () => {
  // Overlay.tsx beside the overlay.ts support module: the barrel's
  // `export * from './Overlay'` resolves overlay.ts first (extension
  // probing .ts before .tsx, case-insensitively on macOS/Windows), so
  // the component is never exported while submit/check/doctor pass.
  it.each(['overlay', 'labels', 'keyboard-nav', 'index'])(
    'rejects reserved id "%s" in spec validation',
    (id) => {
      const res = validateSubmissionSpec(specFor(id));
      expect(res.valid).toBe(false);
      if (!res.valid) expect(res.errors.join(' ')).toContain(id);
    }
  );

  it('submit writes nothing for a reserved id', () => {
    const proj = createTempProject();
    const res = submitComponentSpec(proj, specFor('overlay'));
    expect(res.success).toBe(false);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Overlay.tsx'))).toBe(false);
  });

  it('submit refuses when a same-basename module file already exists', () => {
    const proj = createTempProject();
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'RatingChip.ts'), 'export const x = 1;\n');
    const res = submitComponentSpec(proj, specFor('rating-chip'));
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('RatingChip.ts');
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('doctor flags an existing Overlay.tsx / overlay.ts pair', () => {
    const proj = createTempProject();
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'Overlay.tsx'), 'export function Overlay() { return null; }\n');
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'overlay.ts'), 'export const OverlayPortal = null;\n');
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'index.ts'), "export * from './Overlay';\n");
    const check = runDoctor(proj).checks.find((c) => c.id === 'component-deps');
    expect(check?.status).toBe('fail');
    expect(check?.detail).toContain('overlay.ts');
  });

  it('add pre-check names button.ts shadowing Button.tsx and writes nothing', () => {
    const proj = createTempProject();
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'button.ts'), 'export const notButton = 1;\n');
    expect(componentModuleCollisions(['button'], proj).join(' ')).toContain('button.ts');
    expect(installUiComponent(proj, 'button')).toBe(false);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('add modal is refused when a custom Overlay.tsx would be shadowed by overlay.ts', () => {
    const proj = createTempProject();
    fs.writeFileSync(path.join(proj, 'components', 'ui', 'Overlay.tsx'), 'export function Overlay() { return null; }\n');
    expect(componentModuleCollisions(['modal'], proj).join(' ')).toContain('Overlay.tsx');
    expect(installUiComponent(proj, 'modal')).toBe(false);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'overlay.ts'))).toBe(false);
  });
});

describe('component ids whose PascalCase names differ only by case', () => {
  // my-button -> MyButton.tsx and mybutton -> Mybutton.tsx are the same
  // file on macOS/Windows. The second submit used to report success,
  // keep MyButton.tsx (case-variant destination), and register a
  // component whose export does not exist — check then failed on the
  // SSOT submit itself created. With componentCode it overwrote the
  // first component's file instead.
  it('second submit is refused and writes nothing', () => {
    const proj = createTempProject();
    expect(submitComponentSpec(proj, specFor('my-button')).success).toBe(true);
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    const fileBefore = fs.readFileSync(path.join(proj, 'components', 'ui', 'MyButton.tsx'), 'utf-8');

    const res = submitComponentSpec(proj, specFor('mybutton'));
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('my-button');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.readFileSync(path.join(proj, 'components', 'ui', 'MyButton.tsx'), 'utf-8')).toBe(fileBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Mybutton.tsx'))).toBe(false);
  });

  it('componentCode submit cannot overwrite the case-colliding component', () => {
    const proj = createTempProject();
    expect(submitComponentSpec(proj, specFor('my-button')).success).toBe(true);
    const fileBefore = fs.readFileSync(path.join(proj, 'components', 'ui', 'MyButton.tsx'), 'utf-8');
    const res = submitComponentSpec(proj, {
      ...specFor('mybutton'),
      componentCode: 'export function Mybutton() { return null; }\n',
    });
    expect(res.success).toBe(false);
    expect(fs.readFileSync(path.join(proj, 'components', 'ui', 'MyButton.tsx'), 'utf-8')).toBe(fileBefore);
  });

  it('submit refuses to adopt an existing file that does not export the component', () => {
    const proj = createTempProject();
    fs.writeFileSync(
      path.join(proj, 'components', 'ui', 'MetricBadge.tsx'),
      'export function SomethingElse() { return null; }\n'
    );
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    const res = submitComponentSpec(proj, specFor('metric-badge'));
    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('MetricBadge');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
  });

  it('registry save refuses two ids whose PascalCase names differ only by case', () => {
    const proj = createTempProject();
    const { registry } = loadProjectRegistry(proj);
    const button = registry.components.find((c) => c.id === 'button');
    expect(button).toBeTruthy();
    registry.components.push({ ...button!, id: 'but-ton', name: 'But Ton' });
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    expect(() => saveProjectRegistry(proj, registry)).toThrow(/but-ton/);
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
  });
});

describe('case-variant adoption replaces the auto-discovered entry', () => {
  it('SSOT holds only the submitted id for the adopted file', () => {
    const proj = createTempProject();
    fs.writeFileSync(
      path.join(proj, 'components', 'ui', 'metricbadge.tsx'),
      'export function MetricBadge() { return null; }\n'
    );
    expect(submitComponentSpec(proj, specFor('metric-badge')).success).toBe(true);
    const { registry, specErrors } = loadProjectRegistry(proj);
    const ids = registry.components.map((c) => c.id);
    expect(ids).toContain('metric-badge');
    expect(ids).not.toContain('metricbadge');
    expect(specErrors).toEqual([]);
  });
});
