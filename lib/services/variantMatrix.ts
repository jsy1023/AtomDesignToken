import type { AtomManifest } from './atomManifest';

export interface VariantMatrixRow {
  id: string;
  name: string;
  variants: string[];
  types: string[];
  statuses: string[];
  slots: string[];
  combinations: number;
}

export function buildVariantMatrix(manifest: AtomManifest): VariantMatrixRow[] {
  return [...manifest.components]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((c) => ({
      id: c.id,
      name: c.name,
      variants: c.variants,
      types: c.types,
      statuses: c.statuses,
      slots: c.slots,
      combinations:
        Math.max(c.variants.length, 1) *
        Math.max(c.types.length, 1) *
        Math.max(c.statuses.length, 1),
    }));
}

function cell(values: string[]): string {
  return values.length ? values.map((v) => `\`${v}\``).join(', ') : '—';
}

export function renderVariantMatrixMarkdown(manifest: AtomManifest): string {
  const rows = buildVariantMatrix(manifest);
  const total = rows.reduce((sum, r) => sum + r.combinations, 0);
  const lines = [
    '# Component Variant Matrix',
    '',
    '<!-- Generated from atom.manifest.json by lib/services/variantMatrix.ts. Do not edit by hand. -->',
    '',
    `Registered components: **${rows.length}** · variant × type × status combinations: **${total}**`,
    '',
    '| Component | Variants | Types | Statuses | Slots | Combinations |',
    '|---|---|---|---|---|---:|',
    ...rows.map(
      (r) =>
        `| \`${r.id}\` ${r.name} | ${cell(r.variants)} | ${cell(r.types)} | ${cell(r.statuses)} | ${cell(r.slots)} | ${r.combinations} |`,
    ),
    '',
  ];
  return lines.join('\n');
}
