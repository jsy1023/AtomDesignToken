import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { describe, expect, it } from 'vitest';
import {
  invalidComponentIds,
  normalizeCategoryAlias,
  normalizeFontFamily,
  normalizeLegacySpecDocument,
} from '../lib/services/legacySpecMigration';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { startLocalTokenStudio } from '../src/studioServer';

const REPO = path.resolve(__dirname, '..');

/** Consumer project whose tokens.json predates current spellings. */
function legacyProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-legacy-ux-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'components'), { recursive: true });
  const doc = JSON.parse(
    fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8')
  );
  doc.components.button.category = 'Forms';
  doc.components.modal.category = 'Overlay';
  for (const id of ['split', 'grid', 'stack']) {
    for (const variable of Object.values<any>(doc.components[id].variables)) {
      for (const token of Object.values<any>(variable.tokens ?? {})) {
        if (token.targetVariable) token.targetVariable = '--atom-space-2';
      }
    }
  }
  doc.theme.presets.sap.fontFamily = "72 Brand Variable', sans-serif";
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc, null, 2));
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'logsaver-ux-prototype', version: '0.1.0' })
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'components', 'LogsaverSidebar.tsx'),
    'export function LogsaverSidebar() { return <aside>Logsaver</aside>; }\n'
  );
  return dir;
}

describe('legacy spec normalization', () => {
  it('maps category aliases and repairs fontFamily quotes', () => {
    expect(normalizeCategoryAlias('Forms')).toBe('Form');
    expect(normalizeCategoryAlias('Overlay')).toBe('Navigation');
    expect(normalizeCategoryAlias('Overlays')).toBe('Navigation');
    expect(normalizeCategoryAlias('Form')).toBeNull();
    expect(normalizeCategoryAlias('Whatever')).toBeNull();
    expect(normalizeFontFamily("72 Brand Variable', sans-serif")).toBe(
      "'72 Brand Variable', sans-serif"
    );
    expect(normalizeFontFamily('Inter, sans-serif')).toBeNull();
    expect(normalizeFontFamily("'72 Brand Variable', sans-serif")).toBeNull();
  });

  it('realigns targetVariable to the $value alias and reports every fix', () => {
    const doc = {
      palette: { spacing: { '4': { $value: '16px', variable: '--atom-space-4' } } },
      components: {
        split: {
          category: 'Layouts',
          variables: {
            default: {
              tokens: {
                gap: { $value: '{palette.spacing.4}', targetVariable: '--atom-space-2' },
              },
            },
          },
        },
      },
      theme: { presets: { sap: { fontFamily: "72 Brand Variable', sans-serif" } } },
    };
    const fixes = normalizeLegacySpecDocument(doc);
    expect(fixes.map((f) => f.path)).toEqual([
      'components.split.category',
      'components.split.variables.default.tokens.gap.targetVariable',
      'theme.presets.sap.fontFamily',
    ]);
    expect(doc.components.split.variables.default.tokens.gap.targetVariable).toBe(
      '--atom-space-4'
    );
  });

  it('legacy consumer loads without specErrors and the file is untouched on read', () => {
    const dir = legacyProject();
    try {
      const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
      const loaded = loadProjectRegistry(dir);
      expect(loaded.specErrors).toEqual([]);
      expect(loaded.registry.components.find((c) => c.id === 'button')?.category).toBe('Form');
      expect(loaded.registry.components.find((c) => c.id === 'modal')?.category).toBe(
        'Navigation'
      );
      expect(loaded.migrationFixes.length).toBeGreaterThanOrEqual(6);
      expect(
        loaded.localComponents.some((c) => c.id === 'logsaver-sidebar' && c.registered)
      ).toBe(true);
      // A read never silently rewrites the designer's file.
      expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('Fix & Sync persists normalization and manifest Pull succeeds', async () => {
    const dir = legacyProject();
    const studio = startLocalTokenStudio({ port: 0, cwd: dir });
    try {
      await new Promise<void>((resolve) => {
        if (studio.listening) resolve();
        else studio.once('listening', () => resolve());
      });
      const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;
      // Pull works before any manual JSON edit, with fixes reported.
      const manifestRes = await fetch(`${base}/api/studio/manifest`, {
        headers: { Origin: 'null' },
      });
      expect(manifestRes.status).toBe(200);
      const manifestData = await manifestRes.json();
      expect(manifestData.migrationFixes.length).toBeGreaterThanOrEqual(6);
      expect(
        manifestData.manifest.components.some((c: any) => c.id === 'logsaver-sidebar')
      ).toBe(true);

      const fixRes = await fetch(`${base}/api/studio/fix-legacy`, { method: 'POST' });
      expect(fixRes.status).toBe(200);
      const fixData = await fixRes.json();
      expect(fixData.fixes.length).toBeGreaterThanOrEqual(6);
      const written = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
      expect(written).not.toContain('"Forms"');
      expect(written).not.toContain('"Overlay"');
      expect(written).toContain("'72 Brand Variable', sans-serif");
      // After the fix there is nothing left to normalize.
      expect(loadProjectRegistry(dir).migrationFixes).toEqual([]);
    } finally {
      await new Promise<void>((resolve) => studio.close(() => resolve()));
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('invalidComponentIds names quarantined components from files and messages', () => {
    expect(
      invalidComponentIds([
        { file: 'components/ui/Broken.tsx', errors: ['syntax error'] },
        {
          file: 'tokens/tokens.json',
          errors: ['component "button" has unknown component category "Whatever"'],
        },
      ])
    ).toEqual(['broken', 'button']);
    // A renamed export quarantines under its registered id, not the
    // file basename heuristic.
    expect(
      invalidComponentIds(
        [{ file: 'src/components/Widget.tsx', errors: ['syntax error'] }],
        [{ id: 'dashboard-card', sourceFile: 'src/components/Widget.tsx' }]
      )
    ).toContain('dashboard-card');
  });
});
