import { execCli } from './helpers/runCli';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  AI_DESIGN_RULES,
  AI_INSTRUCTIONS_BEGIN,
  AI_INSTRUCTIONS_END,
  aiInstructionMarkersMalformed,
  aiInstructionsInSync,
  aiInstructionsStatus,
  refreshAiInstructions,
  renderAiInstructions,
  upsertAiInstructions,
} from '../lib/services/aiInstructions';
import type { AtomManifest } from '../lib/services/atomManifest';

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('aiInstructions generation from manifest', () => {
  it('renders every registered component, token and template deterministically', () => {
    const block = renderAiInstructions(manifest);
    expect(block).toBe(renderAiInstructions(manifest));
    expect(block).toContain(manifest.contentHash);
    expect(block).toContain(manifest.ssot.tokens);
    for (const c of manifest.components) expect(block).toContain(`| \`${c.id}\` |`);
    for (const id of manifest.tokens.ids) expect(block).toContain(`\`${id}\``);
    for (const t of manifest.templates) expect(block).toContain(`\`${t.id}\``);
    // Recently added components that hand-copied docs missed must appear.
    expect(block).toContain('| `bottom-nav` |');
    expect(block).toContain('plan --check');
  });

  it('shows the real source path of an installed local component', () => {
    // A local component discovered outside components/ui (e.g.
    // src/components/shell/LogsaverShell.tsx) is registered with its real
    // sourcePath, but the generated registry only said "installed: yes" —
    // an AI assembling a prototype from AGENTS.md alone had no import
    // path and would guess @/components/ui/LogsaverShell, which does not
    // exist (same failure plan --code had before it used sourcePath).
    const template = manifest.components.find((c) => c.id === 'button')!;
    const withLocal: AtomManifest = {
      ...manifest,
      components: [
        ...manifest.components,
        {
          ...template,
          id: 'logsaver-shell',
          name: 'LogsaverShell (logsaver-shell)',
          sourcePath: 'src/components/shell/LogsaverShell.tsx',
          origin: 'local' as const,
          composedOf: ['button'],
          installed: true,
        },
      ],
    };
    const row =
      renderAiInstructions(withLocal)
        .split('\n')
        .find((l) => l.startsWith('| `logsaver-shell` |')) ?? '';
    expect(row).toContain('src/components/shell/LogsaverShell.tsx');
    expect(row).toContain('composed of: button');
  });

  it('shows required, typed, literal-option and non-scalar local props', () => {
    // Plan/template validation enforces the recorded local prop contract
    // (requiredProps/propTypes/propOptions/nonScalarProps), but the
    // generated AGENTS.md registry listed only prop names — an AI
    // assembling a prototype from the instructions alone could not know
    // price is a required number, tone only takes hot/cold, or items
    // must be omitted from the plan, so its first plan was rejected for
    // facts the manifest already knew.
    const template = manifest.components.find((c) => c.id === 'button')!;
    const withLocal: AtomManifest = {
      ...manifest,
      components: [
        ...manifest.components,
        {
          ...template,
          id: 'price-tag',
          name: 'PriceTag (price-tag)',
          origin: 'local' as const,
          sourcePath: 'src/components/PriceTag.tsx',
          installed: true,
          props: ['price', 'tone', 'items', 'label'],
          requiredProps: ['price', 'tone', 'items'],
          propTypes: { price: 'number', label: 'string' },
          propOptions: { tone: ['hot', 'cold'] },
          nonScalarProps: { items: 'array' },
        },
      ],
    };
    const row =
      renderAiInstructions(withLocal)
        .split('\n')
        .find((l) => l.startsWith('| `price-tag` |')) ?? '';
    expect(row).toContain('price (required, number)');
    expect(row).toContain('tone (required, one of hot/cold)');
    expect(row).toContain('items (required, array: omit in plan)');
    expect(row).toContain('label (string)');
  });

  it('lists props common to every component once, not on all 50 rows', () => {
    const block = renderAiInstructions(manifest);
    // Common props (id, aria-*, tabIndex, variant, …) used to repeat on
    // every component row, bloating each instruction file by ~13KB and
    // pushing all four past their snapshot budgets.
    for (const prop of ['aria-keyshortcuts', 'tabIndex', 'className']) {
      expect(block.split(prop)).toHaveLength(2);
    }
    expect(block).toContain('Common props (every component below also accepts)');
    // Component-specific props stay on their row; nothing is dropped.
    const buttonRow = block.split('\n').find((l) => l.startsWith('| `button` |')) ?? '';
    expect(buttonRow).toContain('buttonType');
    for (const c of manifest.components) {
      for (const prop of c.props) expect(block).toContain(prop);
    }
  });

  it('includes the mandatory anti-fake design rules verbatim', () => {
    const block = renderAiInstructions(manifest);
    expect(block).toContain('### Design rules (mandatory, verifiable)');
    for (const rule of AI_DESIGN_RULES) expect(block).toContain(rule);
    // The failure modes these rules exist to prevent, pinned by keyword:
    expect(block).toContain('Never re-implement a component surface');
    expect(block).toContain('Copying a token\'s current value');
    expect(block).toContain('recipe <purpose> --apply');
    expect(block).toContain('never claim an unregistered imitation');
    expect(block).toContain('screen element → registered component id → rendered DOM `atom-*` class → installed source file path');
    expect(block).toContain('outermost wrapper element itself');
    expect(block).toContain('never report unverified work as complete');
  });

  it('changes when the manifest registry changes (drift is detectable)', () => {
    const changed: AtomManifest = {
      ...manifest,
      contentHash: 'f'.repeat(64),
      components: manifest.components.filter((c) => c.id !== 'button'),
    };
    const block = renderAiInstructions(changed);
    expect(block).not.toContain('| `button` |');
    expect(aiInstructionsInSync(block, manifest)).toBe(false);
    expect(aiInstructionsInSync(block, changed)).toBe(true);
  });

  it('upserts preserving hand-written content and is idempotent', () => {
    const block = renderAiInstructions(manifest);
    const original = '# My rules\n\nHand-written section.\n';
    const once = upsertAiInstructions(original, block);
    expect(once).toContain('Hand-written section.');
    expect(once).toContain(AI_INSTRUCTIONS_BEGIN);
    expect(once).toContain(AI_INSTRUCTIONS_END);
    expect(upsertAiInstructions(once, block)).toBe(once);
    const stale = once.replace(manifest.contentHash, '0'.repeat(64));
    expect(aiInstructionsInSync(stale, manifest)).toBe(false);
    expect(upsertAiInstructions(stale, block)).toBe(once);
  });

  it('damaged markers are not in sync, explicit upsert repairs, auto-refresh skips', () => {
    const block = renderAiInstructions(manifest);
    const stale = block.replace(manifest.contentHash, '0'.repeat(64));
    // Fresh block present but a stale duplicate remains: AI still reads both.
    const duplicated = `# mine\n\n${stale}\n\n## notes\nkeep me\n\n${block}\n`;
    expect(aiInstructionMarkersMalformed(duplicated)).toBe(true);
    expect(aiInstructionsInSync(duplicated, manifest)).toBe(false);
    const repaired = upsertAiInstructions(duplicated, block);
    expect(repaired).toContain('keep me');
    expect(repaired.split(AI_INSTRUCTIONS_BEGIN)).toHaveLength(2);
    expect(repaired).not.toContain('0'.repeat(64));
    expect(aiInstructionsInSync(repaired, manifest)).toBe(true);
    expect(upsertAiInstructions(repaired, block)).toBe(repaired);

    // END deleted: the generated region runs to EOF, check must fail.
    const unterminated = `# mine\n\n${stale.replace(AI_INSTRUCTIONS_END, '')}`;
    expect(aiInstructionMarkersMalformed(unterminated)).toBe(true);
    expect(aiInstructionsInSync(unterminated, manifest)).toBe(false);
    const fixed = upsertAiInstructions(unterminated, block);
    expect(fixed).toContain('# mine');
    expect(aiInstructionsInSync(fixed, manifest)).toBe(true);

    // Orphan END before the block: marker removed, hand-written kept.
    const orphanEnd = `${AI_INSTRUCTIONS_END}\n# mine\n\n${block}\n`;
    expect(aiInstructionsInSync(orphanEnd, manifest)).toBe(false);
    const cleaned = upsertAiInstructions(orphanEnd, block);
    expect(cleaned.split(AI_INSTRUCTIONS_END)).toHaveLength(2);
    expect(cleaned).toContain('# mine');
    expect(aiInstructionsInSync(cleaned, manifest)).toBe(true);

    // Automatic refresh (studio/theme) must not delete an ambiguous
    // unterminated region; it reports malformed and leaves the file alone.
    const files = new Map([['AGENTS.md', unterminated]]);
    const read = (f: string) => files.get(f) ?? null;
    expect(aiInstructionsStatus(manifest, read)[0]).toMatchObject({
      present: true, inSync: false, malformed: true,
    });
    const after = refreshAiInstructions(manifest, read, (f, c) => files.set(f, c));
    expect(after[0]).toMatchObject({ inSync: false, malformed: true, updated: false });
    expect(files.get('AGENTS.md')).toBe(unterminated);
  });

  it('CRLF checkouts (Windows autocrlf) stay in sync and upsert keeps CRLF', () => {
    const block = renderAiInstructions(manifest);
    const lf = upsertAiInstructions('# My rules\n\nHand-written section.\n', block);
    const crlf = lf.replace(/\n/g, '\r\n');
    // Same content, only line endings differ: the gate must not call it stale.
    expect(aiInstructionsInSync(crlf, manifest)).toBe(true);
    // A stale CRLF file is still stale, and repairing it must not leave a
    // mixed-ending file (hand-written CRLF + generated LF).
    const staleCrlf = crlf.replace(manifest.contentHash, '0'.repeat(64));
    expect(aiInstructionsInSync(staleCrlf, manifest)).toBe(false);
    const repaired = upsertAiInstructions(staleCrlf, block);
    expect(repaired).toBe(crlf);
    expect(repaired.replace(/\r\n/g, '')).not.toContain('\n');
    // Appending to a hand-written CRLF file with no block yet keeps CRLF too.
    const appended = upsertAiInstructions('# My rules\r\n', block);
    expect(appended.replace(/\r\n/g, '')).not.toContain('\n');
    expect(aiInstructionsInSync(appended, manifest)).toBe(true);
  });

  it('CLI --write/--check round-trips in a fixture project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-instructions-'));
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# Fixture\n');
    const cli = [path.join(process.cwd(), 'src/cli.ts'), 'instructions'];
    const run = (extra: string[]) =>
      execCli([...cli, ...extra], { cwd: dir, encoding: 'utf-8' });
    // Stale before write.
    expect(() => run(['--check'])).toThrow();
    run(['--target=all', '--write']);
    for (const f of ['AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md']) {
      const text = fs.readFileSync(path.join(dir, f), 'utf-8');
      expect(aiInstructionsInSync(text, manifest)).toBe(true);
    }
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('# Fixture');
    expect(run(['--target=all', '--check'])).toContain('in sync');
    // Print mode emits the block without touching files.
    expect(run([])).toContain(AI_INSTRUCTIONS_BEGIN);
  }, 60_000);
});
