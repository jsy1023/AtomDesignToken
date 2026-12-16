import type { AtomManifest } from './atomManifest';

/**
 * AI instruction surfaces (AGENTS.md / CLAUDE.md / .cursorrules / GEMINI.md)
 * used to be hand-copied snapshots of the component/token registry, so they
 * drifted: stale SSOT paths, missing components (BottomNav, Sheet), wrong
 * variant vocabulary. This module renders the registry section of those
 * files deterministically from atom.manifest.json instead. The generated
 * block is fenced by markers; everything outside the markers stays
 * hand-written, and `atomsystem instructions --check` fails when the block
 * no longer matches the manifest, so AI rules cannot silently drift.
 */
export const AI_INSTRUCTIONS_BEGIN =
  '<!-- BEGIN atomsystem:generated (do not edit; run: npx atomsystem instructions --write) -->';
export const AI_INSTRUCTIONS_END = '<!-- END atomsystem:generated -->';

export const AI_INSTRUCTION_TARGETS = {
  agents: 'AGENTS.md',
  claude: 'CLAUDE.md',
  cursor: '.cursorrules',
  gemini: 'GEMINI.md',
} as const;
export type AiInstructionTarget = keyof typeof AI_INSTRUCTION_TARGETS;

function list(values: string[]): string {
  return values.length > 0 ? values.join(', ') : '—';
}

function tokenGroups(ids: string[]): Array<[string, string[]]> {
  const groups = new Map<string, string[]>();
  for (const id of [...ids].sort()) {
    // --atom-color-primary -> color, --atom-space-4 -> space
    const group = id.replace(/^--atom-/, '').split('-')[0] || 'misc';
    const bucket = groups.get(group) ?? [];
    bucket.push(id);
    groups.set(group, bucket);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

/** Deterministic markdown block (markers included) generated from the manifest. */
export function renderAiInstructions(manifest: AtomManifest): string {
  const components = [...manifest.components].sort((a, b) => a.id.localeCompare(b.id));
  const templates = [...manifest.templates].sort((a, b) => a.id.localeCompare(b.id));
  const lines: string[] = [
    AI_INSTRUCTIONS_BEGIN,
    '',
    '## AtomSystem registry (generated from atom.manifest.json)',
    '',
    `- Manifest contentHash: \`${manifest.contentHash}\` · schema v${manifest.schemaVersion} · studio port ${manifest.studio.port}`,
    `- SSOT tokens: \`${manifest.ssot.tokens}\` · components: \`${manifest.outputs.componentsDir}\` · templates: \`${manifest.outputs.templatesDir}\``,
    '- Only use the registered components, props, variants, types, statuses, slots and token ids below. Do not invent components or hardcode raw colors/spacing/sizes.',
    '- Design requests are composition plans: validate with `npx atomsystem plan --check <plan.json>` before assembling (Figma or code). Raw values (hex, px, arbitrary classes, `style`) are rejected; use `*Token` fields with token ids.',
    '- If this block is stale, regenerate it: `npx atomsystem manifest && npx atomsystem instructions --write` (CI: `npx atomsystem instructions --check`).',
    '',
    `### Registered components (${components.length})`,
    '',
    '| id | name | installed | props | variants | types | statuses | slots |',
    '|---|---|---|---|---|---|---|---|',
  ];
  for (const c of components) {
    lines.push(
      `| \`${c.id}\` | ${c.name} | ${c.installed ? 'yes' : 'no (add first)'} | ${list(c.props)} | ${list(c.variants)} | ${list(c.types)} | ${list(c.statuses)} | ${list(c.slots)} |`,
    );
  }
  lines.push('', `### Registered tokens (${manifest.tokens.ids.length})`, '');
  for (const [group, ids] of tokenGroups(manifest.tokens.ids)) {
    lines.push(`- **${group}** (${ids.length}): ${ids.map((id) => `\`${id}\``).join(', ')}`);
  }
  lines.push('', `### Registered templates (${templates.length})`, '');
  if (templates.length === 0) lines.push('- (none)');
  for (const t of templates) {
    lines.push(
      `- \`${t.id}\` (${t.path}) — components: ${list(t.componentRefs)}; tokens: ${list(t.tokenRefs)}`,
    );
  }
  lines.push('', AI_INSTRUCTIONS_END);
  return lines.join('\n');
}

/**
 * Insert or replace the generated block in an instruction file, preserving
 * all hand-written content outside the markers. Appends the block when the
 * file has none yet.
 */
export function upsertAiInstructions(existing: string, block: string): string {
  const begin = existing.indexOf(AI_INSTRUCTIONS_BEGIN);
  const end = existing.indexOf(AI_INSTRUCTIONS_END);
  if (begin !== -1 && end !== -1 && end > begin) {
    return existing.slice(0, begin) + block + existing.slice(end + AI_INSTRUCTIONS_END.length);
  }
  const trimmed = existing.replace(/\s+$/, '');
  return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}

/** True when the file already contains exactly the block for this manifest. */
export function aiInstructionsInSync(existing: string, manifest: AtomManifest): boolean {
  return existing.includes(renderAiInstructions(manifest));
}

export interface AiInstructionsFileStatus {
  target: AiInstructionTarget;
  file: string;
  present: boolean;
  inSync: boolean;
  updated?: boolean;
}

/**
 * Status of every instruction file against a manifest. `readFile` returns
 * null for a missing file; injected so the core stays filesystem-free.
 */
export function aiInstructionsStatus(
  manifest: AtomManifest,
  readFile: (file: string) => string | null
): AiInstructionsFileStatus[] {
  return (Object.entries(AI_INSTRUCTION_TARGETS) as Array<[AiInstructionTarget, string]>).map(
    ([target, file]) => {
      const existing = readFile(file);
      return {
        target,
        file,
        present: existing !== null,
        inSync: existing !== null && aiInstructionsInSync(existing, manifest),
      };
    }
  );
}

/**
 * Regenerate the block in every instruction file that already exists
 * (studio token edits call this so AI rules never lag the manifest).
 * Missing files are reported, not created. Returns post-refresh status.
 */
export function refreshAiInstructions(
  manifest: AtomManifest,
  readFile: (file: string) => string | null,
  writeFile: (file: string, content: string) => void
): AiInstructionsFileStatus[] {
  const block = renderAiInstructions(manifest);
  return aiInstructionsStatus(manifest, readFile).map((status) => {
    if (!status.present || status.inSync) return { ...status, updated: false };
    writeFile(status.file, upsertAiInstructions(readFile(status.file) ?? '', block));
    return { ...status, inSync: true, updated: true };
  });
}
