import type { AtomManifest } from './atomManifest';
import { isAddInstallableComponent } from './componentDeps';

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

/**
 * Non-negotiable design rules for AI agents building screens with
 * atomsystem. Added after an agent claimed a screen was built with
 * atomsystem when it had only copied token values and hand-rolled the
 * card/button/input surfaces in custom CSS, then reported it complete
 * without ever rendering it (the background color never applied).
 * Every rule is phrased so compliance can be checked, not just promised.
 */
export const AI_DESIGN_RULES: string[] = [
  'Build screens ONLY from the registered atomsystem components below. Never re-implement a component surface (card, button, input, select, badge, tabs, modal, toast, progress, switch, checkbox, …) with custom CSS classes or raw HTML. Custom CSS is allowed for layout spacing/positioning only (flex/grid/gap/margin/padding with token values), never for a surface\'s background, border, radius, shadow, or typography.',
  'Never hardcode or copy token values (hex, px, font sizes). Reference tokens only as `var(--atom-*)` variables from the generated CSS, or as token ids in plans. Copying a token\'s current value into your own stylesheet is hardcoding, even if the value matches today.',
  'Get components through the consumer path before designing: `npx atomsystem init`, then `npx atomsystem recipe <purpose> --apply` and/or `npx atomsystem add <component>`, and import the installed source from the components directory. Do not write look-alike components from memory.',
  'If a needed component is not registered below, say so explicitly and stop or ask. Never fake it with custom CSS and never claim an unregistered imitation is an atomsystem component.',
  'Claiming "built with atomsystem" requires evidence: a mapping table of screen element → registered component id → rendered DOM `atom-*` class → installed source file path. Without that mapping, do not make the claim.',
  'Apply page background and surface colors from tokens on the outermost wrapper element itself (not only on `body`/`html`, which hosts may override), and verify the background is visibly distinct from card surfaces.',
  'Anti-AI-slop (enforced by `npx atomsystem check slop`, `plan --check` and MCP audit_project slopFindings — zero slop errors required): no decorative gradients, no neon glow/glass blur, no decorative shadows or hover lift on non-overlay surfaces (flat solid color, borders, typography, spacing only); never nest a Card inside Card; never repeat the same symmetric 3-column card grid in consecutive sections — vary the layout rhythm (asymmetric Split, spec/metric bar, table, list, accordion); no badge spam (max 2 per card, 5 per section); no cliché placeholder copy ("Revolutionize", "Unleash the power", generic all-in-one claims).',
  'Homepages/landing pages start from a registered landing recipe (`landing-saas`, `landing-devtool`, `landing-editorial` via `npx atomsystem recipe 홈페이지 --apply`), never from a blank page or a generic card grid. Structure: Navbar -> Hero -> proof/spec -> alternating features -> pricing/interactive -> FAQ/CTA -> Footer, built from Heading/Text/Eyebrow, Media, Section, Split/Grid and Footer with exactly one h1, sections wrapped in Layout as="main", a Footer landmark, and alt text on every Media.',
  'Before reporting a screen complete, actually render it and inspect the result (screenshot and/or rendered DOM class list): confirm styles applied, background color visible, components present with their `atom-*` classes, and interactions working. If you did not render it, say "not rendered/verified" — never report unverified work as complete.',
];

function list(values: string[]): string {
  return values.length > 0 ? values.join(', ') : '—';
}

/**
 * Prop name plus the recorded contract plan/template validation enforces
 * for custom components (required, primitive type, literal options,
 * non-scalar kind). Without it the registry listed names only, so an AI
 * assembling from these instructions alone learned price is a required
 * number — or that items must be omitted from the plan — only from a
 * rejected plan, for facts the manifest already knew.
 */
function propLabel(
  component: AtomManifest['components'][number],
  prop: string,
): string {
  const notes: string[] = [];
  if (component.requiredProps?.includes(prop)) notes.push('required');
  const options = component.propOptions?.[prop];
  const type = component.propTypes?.[prop];
  const nonScalar = component.nonScalarProps?.[prop];
  if (options?.length) notes.push(`one of ${options.join('/')}`);
  else if (type) notes.push(Array.isArray(type) ? type.join('/') : type);
  else if (nonScalar) notes.push(`${nonScalar}: omit in plan`);
  return notes.length > 0 ? `${prop} (${notes.join(', ')})` : prop;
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
    '### Design rules (mandatory, verifiable)',
    '',
    ...AI_DESIGN_RULES.map((rule, i) => `${i + 1}. ${rule}`),
    '',
    `### Registered components (${components.length})`,
    '',
  ];
  // Props every component accepts (id, aria-*, tabIndex, variant, …) are
  // listed once here instead of repeating on every row: the repetition
  // bloated each instruction file by ~13KB (50 rows) for zero information.
  const commonProps =
    components.length > 0
      ? components[0].props.filter((prop) => components.every((c) => c.props.includes(prop)))
      : [];
  if (commonProps.length > 0) {
    lines.push(`- Common props (every component below also accepts): ${list(commonProps)}`, '');
  }
  lines.push(
    '| id | name | installed | props (component-specific) | variants | types | statuses | slots |',
    '|---|---|---|---|---|---|---|---|',
  );
  for (const c of components) {
    lines.push(
      `| \`${c.id}\` | ${c.name}${c.origin === 'local' ? ` (local${c.sourcePath ? `, source: ${c.sourcePath}` : ''}${c.composedOf?.length ? `, composed of: ${c.composedOf.join(', ')}` : ''}${c.exportName ? `, export: ${c.exportName}` : ''}${c.exportKind === 'default' ? ', default export' : ''})` : ''} | ${c.installed ? 'yes' : isAddInstallableComponent(c.id) ? 'no (add first)' : `no (custom: restore ${c.sourcePath ?? `components/ui/${c.id}.tsx`})`} | ${list(c.props.filter((prop) => !commonProps.includes(prop) || propLabel(c, prop) !== prop).map((prop) => propLabel(c, prop)))} | ${list(c.variants)} | ${list(c.types)} | ${list(c.statuses)} | ${list(c.slots)} |`,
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

interface MarkerScan {
  /** Generated regions [start, end) — end is past END, or EOF if unterminated. */
  regions: Array<{ start: number; end: number; terminated: boolean }>;
  /** Orphan END markers outside any region, as [start, end) spans. */
  orphanEnds: Array<{ start: number; end: number }>;
  malformed: boolean;
}

function scanAiInstructionMarkers(existing: string): MarkerScan {
  const regions: MarkerScan['regions'] = [];
  const orphanEnds: MarkerScan['orphanEnds'] = [];
  let malformed = false;
  let open: number | null = null;
  let cursor = 0;
  for (;;) {
    const begin = existing.indexOf(AI_INSTRUCTIONS_BEGIN, cursor);
    const end = existing.indexOf(AI_INSTRUCTIONS_END, cursor);
    if (begin === -1 && end === -1) break;
    if (end !== -1 && (begin === -1 || end < begin)) {
      if (open === null) {
        orphanEnds.push({ start: end, end: end + AI_INSTRUCTIONS_END.length });
        malformed = true;
      } else {
        regions.push({ start: open, end: end + AI_INSTRUCTIONS_END.length, terminated: true });
        open = null;
      }
      cursor = end + AI_INSTRUCTIONS_END.length;
    } else {
      if (open !== null) malformed = true; // nested BEGIN inside a region
      else open = begin;
      cursor = begin + AI_INSTRUCTIONS_BEGIN.length;
    }
  }
  if (open !== null) {
    // END deleted: the generated region runs to EOF.
    regions.push({ start: open, end: existing.length, terminated: false });
    malformed = true;
  }
  if (regions.length > 1) malformed = true;
  return { regions, orphanEnds, malformed };
}

/**
 * True when the generated-block markers are damaged: duplicated blocks, a
 * missing END, a nested BEGIN, or an orphan END. A fresh block sitting next
 * to a stale duplicate still leaves the stale registry readable by AI, so
 * damaged markers are never "in sync" even when the fresh block is present.
 */
export function aiInstructionMarkersMalformed(existing: string): boolean {
  return scanAiInstructionMarkers(existing).malformed;
}

/**
 * Insert or replace the generated block in an instruction file, preserving
 * all hand-written content outside the markers. Appends the block when the
 * file has none yet. Explicit repair of damaged markers: duplicate blocks
 * collapse to the first position, orphan END markers are removed, and an
 * unterminated region (missing END) is replaced through EOF — that region
 * is generated content by the marker contract. Automatic refresh paths do
 * not call this on malformed files (see refreshAiInstructions).
 */
export function upsertAiInstructions(existing: string, block: string): string {
  // A Windows checkout (core.autocrlf) turns the whole file CRLF. Writing
  // the generated block back as LF would leave a mixed-ending file and the
  // next checkout would flip it again, so the block follows the file's own
  // dominant line ending; new files stay LF.
  const crlfCount = existing.split('\r\n').length - 1;
  const loneLfCount = existing.replace(/\r\n/g, '').split('\n').length - 1;
  const eol = crlfCount > 0 && crlfCount >= loneLfCount ? '\r\n' : '\n';
  const localBlock = block.replace(/\r\n|\r/g, '\n').replace(/\n/g, eol);
  const { regions, orphanEnds } = scanAiInstructionMarkers(existing);
  if (regions.length === 0 && orphanEnds.length === 0) {
    const trimmed = existing.replace(/\s+$/, '');
    return trimmed ? `${trimmed}${eol}${eol}${localBlock}${eol}` : `${localBlock}${eol}`;
  }
  const spans = [
    ...regions.map((r, i) => ({ ...r, replacement: i === 0 ? localBlock + (r.terminated ? '' : eol) : '' })),
    ...orphanEnds.map((r) => ({ ...r, terminated: true, replacement: '' })),
  ].sort((a, b) => a.start - b.start);
  let out = '';
  let cursor = 0;
  for (const span of spans) {
    out += existing.slice(cursor, span.start) + span.replacement;
    cursor = span.end;
  }
  out += existing.slice(cursor);
  if (regions.length === 0) {
    const trimmed = out.replace(/\s+$/, '');
    return trimmed ? `${trimmed}${eol}${eol}${localBlock}${eol}` : `${localBlock}${eol}`;
  }
  return out;
}

/** True only when the file holds exactly one generated block, matching this manifest. */
export function aiInstructionsInSync(existing: string, manifest: AtomManifest): boolean {
  const { regions, malformed } = scanAiInstructionMarkers(existing);
  if (malformed || regions.length !== 1) return false;
  // Line endings alone are not drift: a CRLF checkout of the same block
  // (Windows autocrlf) must pass the gate instead of looping stale→write.
  const region = existing.slice(regions[0].start, regions[0].end).replace(/\r\n|\r/g, '\n');
  return region === renderAiInstructions(manifest);
}

export interface AiInstructionsFileStatus {
  target: AiInstructionTarget;
  file: string;
  present: boolean;
  inSync: boolean;
  /** Markers damaged (duplicate/unterminated/orphan); needs explicit --write repair. */
  malformed: boolean;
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
        malformed: existing !== null && aiInstructionMarkersMalformed(existing),
      };
    }
  );
}

/**
 * Regenerate the block in every instruction file that already exists
 * (studio token edits call this so AI rules never lag the manifest).
 * Missing files are reported, not created. Files with damaged markers are
 * reported malformed and left untouched: repairing an unterminated region
 * deletes through EOF, which only an explicit `instructions --write` may do.
 * Returns post-refresh status.
 */
export function refreshAiInstructions(
  manifest: AtomManifest,
  readFile: (file: string) => string | null,
  writeFile: (file: string, content: string) => void
): AiInstructionsFileStatus[] {
  const block = renderAiInstructions(manifest);
  return aiInstructionsStatus(manifest, readFile).map((status) => {
    if (!status.present || status.inSync || status.malformed) return { ...status, updated: false };
    writeFile(status.file, upsertAiInstructions(readFile(status.file) ?? '', block));
    return { ...status, inSync: true, updated: true };
  });
}
