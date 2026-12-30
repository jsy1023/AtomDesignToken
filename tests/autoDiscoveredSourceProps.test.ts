import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const tempDirs: string[] = [];

function createProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-source-props-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --bg-primary: #ffffff; }\n');
  fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), ':root { --atom-space-4: 16px; }\n');
  // A designer's own component dropped into components/ui: sync
  // auto-discovers it, but its real API is only `label`.
  // A second component in the same file: its props must not merge
  // into PriceTag's registration (text would become a required
  // PriceTag prop the component does not accept).
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'PriceTag.tsx'),
    'interface PriceTagProps {\n  label: string;\n}\n' +
      'export function PriceTag({ label }: PriceTagProps) {\n' +
      '  return <span>{label}</span>;\n}\n' +
      'interface PriceBadgeProps {\n  text: string;\n  tone?: string;\n}\n' +
      'export function PriceBadge({ text, tone }: PriceBadgeProps) {\n' +
      '  return <span data-tone={tone}>{text}</span>;\n}\n'
  );
  // Two components whose props types match neither the file nor a
  // single component: no signature can be attributed, so no exact
  // claim and no invented required props.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'Combo.tsx'),
    'interface AlphaProps {\n  alpha: string;\n}\n' +
      'export function Alpha({ alpha }: AlphaProps) {\n  return <span>{alpha}</span>;\n}\n' +
      'interface BetaProps {\n  beta: string;\n}\n' +
      'export function Beta({ beta }: BetaProps) {\n  return <span>{beta}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'ChipButton.tsx'),
    "import type { ButtonHTMLAttributes } from 'react';\n" +
      'interface ChipButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {\n' +
      '  tone?: string;\n}\n' +
      'export function ChipButton({ tone, ...rest }: ChipButtonProps) {\n' +
      '  return <button data-tone={tone} {...rest} />;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'NoteCard.tsx'),
    "import type { ReactNode } from 'react';\n" +
      'interface NoteCardProps {\n  title?: string;\n  children: ReactNode;\n}\n' +
      'export function NoteCard({ title, children }: NoteCardProps) {\n' +
      '  return <section>{title}{children}</section>;\n}\n'
  );
  // Nested object prop: min/max belong to `range`, they are not
  // top-level props of the component.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'Gauge.tsx'),
    'interface GaugeProps {\n' +
      '  value: number;\n' +
      '  range?: {\n' +
      '    min: number;\n' +
      '    max: number;\n' +
      '  };\n' +
      '  label?: string;\n' +
      '}\n' +
      'export function Gauge({ value, range, label }: GaugeProps) {\n' +
      '  return <span>{label}{value}{range?.min}</span>;\n}\n'
  );
  // Intersection-composed props: the member list in this file is
  // incomplete (BaseProps lives elsewhere), so no exact claim.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'SaleTag.tsx'),
    "import type { BaseProps } from './base';\n" +
      'type SaleTagProps = {\n' +
      '  label: string;\n' +
      '} & BaseProps;\n' +
      'export function SaleTag({ label }: SaleTagProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // Compact one-line props (common in hand-written components) and
  // method-style callback props: every member is a real prop, not
  // only the first one on the line.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'StatPill.tsx'),
    'interface StatPillProps { label: string; count: number; onSelect?: () => void; }\n' +
      'export function StatPill({ label, count }: StatPillProps) {\n' +
      '  return <span>{label}{count}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'MenuRow.tsx'),
    'interface MenuRowProps {\n' +
      '  label: string;\n' +
      '  onActivate(id: string): void;\n' +
      '  onHover?: (id: string) => void;\n' +
      '}\n' +
      'export function MenuRow({ label }: MenuRowProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // Index signature: arbitrary extra props are accepted, so an
  // exact member list would reject real usage.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'DataRow.tsx'),
    'interface DataRowProps {\n' +
      '  label: string;\n' +
      '  [key: string]: unknown;\n' +
      '}\n' +
      'export function DataRow({ label }: DataRowProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // Union props: only the first branch is in the first block, so an
  // exact claim would force `label` and reject the `text` branch.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'PromoTag.tsx'),
    'type PromoTagProps = { label: string } | { text: string; tone?: string };\n' +
      'export function PromoTag(props: PromoTagProps) {\n' +
      "  return <span>{'label' in props ? props.label : props.text}</span>;\n}\n"
  );
  // React-qualified composition is the same readable passthrough /
  // children contract as the bare imported names.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'ReactChip.tsx'),
    "import type * as React from 'react';\n" +
      'interface ReactChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {\n' +
      '  tone?: string;\n}\n' +
      'export function ReactChip({ tone, ...rest }: ReactChipProps) {\n' +
      '  return <button data-tone={tone} {...rest} />;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'ReactWrap.tsx'),
    "import type * as React from 'react';\n" +
      'type ReactWrapProps = React.PropsWithChildren<{ title: string }>;\n' +
      'export function ReactWrap({ title, children }: ReactWrapProps) {\n' +
      '  return <section>{title}{children}</section>;\n}\n'
  );
  // A brace inside a string-literal type must not end the props
  // block early and drop the members after it.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'MarkTag.tsx'),
    "interface MarkTagProps { glyph: '}'; label: string }\n" +
      'export function MarkTag({ glyph, label }: MarkTagProps) {\n' +
      '  return <span>{glyph}{label}</span>;\n}\n'
  );
  // Hyphenated props must be quoted in TypeScript ('aria-label'),
  // the same spelling the built-in components use; a single-quoted
  // name is a real prop, not a member to drop from an exact claim.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'IconTag.tsx'),
    'interface IconTagProps {\n' +
      "  'aria-label': string;\n" +
      "  'data-testid'?: string;\n" +
      '  label?: string;\n' +
      '}\n' +
      "export function IconTag({ 'aria-label': ariaLabel, label }: IconTagProps) {\n" +
      '  return <span aria-label={ariaLabel}>{label}</span>;\n}\n'
  );
  // An apostrophe inside a comment is not a string literal: it must
  // not swallow every member after it into one unparseable segment
  // while the signature still claims to be exact.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'HintTag.tsx'),
    'interface HintTagProps {\n' +
      "  /** Don't render the hint when it is empty. */\n" +
      '  hint: string;\n' +
      '  tone?: string;\n' +
      '}\n' +
      'export function HintTag({ hint, tone }: HintTagProps) {\n' +
      '  return <span data-tone={tone}>{hint}</span>;\n}\n'
  );
  // Inline parameter types belong to the component that declares
  // them: a sibling component and a helper function in the same
  // file must not merge their members (required ones included)
  // into this component's registration.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'InlineTag.tsx'),
    'export function InlineTag({ label }: { label: string }) {\n' +
      '  return <span>{label}</span>;\n}\n' +
      'export function InlineBadge({ text, tone }: { text: string; tone?: string }) {\n' +
      '  return <span data-tone={tone}>{text}</span>;\n}\n' +
      'function formatPrice({ value, currency }: { value: number; currency: string }) {\n' +
      '  return `${currency}${value}`;\n}\n'
  );
  // Same for destructured parameter lists whose props types live
  // elsewhere: the sibling's destructured names are not this
  // component's props.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'PlainTag.tsx'),
    "import type { TagProps, BadgeProps } from './types';\n" +
      'export function PlainTag({ label }: TagProps) {\n' +
      '  return <span>{label}</span>;\n}\n' +
      'export function PlainBadge({ text }: BadgeProps) {\n' +
      '  return <span>{text}</span>;\n}\n'
  );
  // Braces in default values and nested destructures are ordinary
  // hand-written components: the signature must still be read
  // instead of falling back to the invented common axes, and a
  // comma inside a string default must not invent a prop.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'DefaultTag.tsx'),
    'export function DefaultTag({ label, style = {}, onClose = () => {} }: ' +
      '{ label: string; style?: object; onClose?: () => void }) {\n' +
      '  return <span style={style} onClick={onClose}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'SepTag.tsx'),
    "export function SepTag({ label = 'a,b', tone }: { label?: string; tone?: string }) {\n" +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'UserTag.tsx'),
    'export function UserTag({ user: { name }, label }: ' +
      '{ user: { name: string }; label: string }) {\n' +
      '  return <span>{label}{name}</span>;\n}\n'
  );
  // Props type imported from a sibling types file (the usual layout
  // in a real project): the destructured names alone are not the
  // whole API — tone is a real prop and label is required, neither
  // of which a destructure-only reading can know.
  fs.writeFileSync(
    path.join(dir, 'components', 'imported-tag-types.ts'),
    'export interface ImportedTagProps {\n  label: string;\n  tone?: string;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'ImportedTag.tsx'),
    "import type { ImportedTagProps } from '../imported-tag-types';\n" +
      'export function ImportedTag({ label }: ImportedTagProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // Same, without destructuring: props.label is the only usage.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'props-only-tag-types.ts'),
    'export interface PropsOnlyTagProps {\n  label: string;\n  tone?: string;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'PropsOnlyTag.tsx'),
    "import type { PropsOnlyTagProps } from './props-only-tag-types';\n" +
      'export function PropsOnlyTag(props: PropsOnlyTagProps) {\n' +
      '  return <span>{props.label}</span>;\n}\n'
  );
  // Props type from an external package cannot be read: the known
  // destructured names register, but no exact claim and no invented
  // axes may stand in for the unread remainder.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'ExternalTag.tsx'),
    "import type { ExternalTagProps } from '@acme/ui';\n" +
      'export function ExternalTag({ label }: ExternalTagProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // Inline type intersected with an unread base: label is known and
  // required, the base members are not.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'InlineIntersectTag.tsx'),
    "import type { BaseProps } from './base';\n" +
      'export function InlineIntersectTag({ label }: { label: string } & BaseProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // The submit scaffold's own shape: HTMLAttributes with the native
  // string `title` omitted so the component can redeclare it as
  // rich content. The Omit wrapper must not make the whole
  // signature unreadable.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'OmitChip.tsx'),
    "import type * as React from 'react';\n" +
      "export interface OmitChipProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {\n" +
      '  title?: React.ReactNode;\n' +
      '  score?: number;\n' +
      '}\n' +
      'export function OmitChip({ title, score, ...rest }: OmitChipProps) {\n' +
      '  return <div {...rest}>{title}{score}</div>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'OmitWrap.tsx'),
    "import type * as React from 'react';\n" +
      "export type OmitWrapProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> & {\n" +
      '  title?: string;\n' +
      '  label: string;\n' +
      '};\n' +
      'export function OmitWrap({ title, label, ...rest }: OmitWrapProps) {\n' +
      '  return <div {...rest} title={title}>{label}</div>;\n}\n'
  );
  // ComponentProps<'button'> is the same native passthrough spelled
  // through the tag name; Aria/DOMAttributes likewise. All three
  // used to read as unreadable, dropping the real label prop.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'NativeChip.tsx'),
    "import type * as React from 'react';\n" +
      "export type NativeChipProps = React.ComponentProps<'button'> & {\n" +
      '  label: string;\n  score?: number;\n};\n' +
      'export function NativeChip({ label, score, ...rest }: NativeChipProps) {\n' +
      '  return <button {...rest}>{label}{score}</button>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'RefChip.tsx'),
    "import type * as React from 'react';\n" +
      "export interface RefChipProps extends Omit<React.ComponentPropsWithoutRef<'div'>, 'title'> {\n" +
      '  label: string;\n}\n' +
      'export function RefChip({ label, ...rest }: RefChipProps) {\n' +
      '  return <div {...rest}>{label}</div>;\n}\n'
  );
  // DetailedHTMLProps / HTMLProps / SVGProps are the same native
  // passthrough under other React names; PropsWithRef wraps the
  // member block; Pick<attrs, ...> accepts only the picked keys.
  // All read as unreadable and dropped the real label prop.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'DetailedChip.tsx'),
    "import type * as React from 'react';\n" +
      'export interface DetailedChipProps extends React.DetailedHTMLProps<React.ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement> {\n' +
      '  label: string;\n}\n' +
      'export function DetailedChip({ label, ...rest }: DetailedChipProps) {\n' +
      '  return <button {...rest}>{label}</button>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'SvgIcon.tsx'),
    "import type * as React from 'react';\n" +
      'export interface SvgIconProps extends React.SVGProps<SVGSVGElement> {\n' +
      '  label: string;\n}\n' +
      'export function SvgIcon({ label, ...rest }: SvgIconProps) {\n' +
      '  return <svg {...rest} aria-label={label} />;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'PickChip.tsx'),
    "import type * as React from 'react';\n" +
      "export interface PickChipProps extends Pick<React.HTMLAttributes<HTMLDivElement>, 'id' | 'className'> {\n" +
      '  label: string;\n}\n' +
      'export function PickChip({ label, id, className }: PickChipProps) {\n' +
      '  return <div id={id} className={className}>{label}</div>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'RefWrap.tsx'),
    "import type * as React from 'react';\n" +
      'export type RefWrapProps = React.PropsWithRef<{\n' +
      '  label: string;\n}>;\n' +
      'export function RefWrap({ label }: RefWrapProps) {\n' +
      '  return <span>{label}</span>;\n}\n'
  );
  // A named base composed into the props declaration — declared in
  // the same file, imported from a sibling types file, or trailing
  // an intersection — is fully readable, yet the whole signature
  // used to bail to the invented common axes and drop label/tone.
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'LocalBaseChip.tsx'),
    'interface ChipBase {\n  tone?: string;\n}\n' +
      'export interface LocalBaseChipProps extends ChipBase {\n' +
      '  label: string;\n}\n' +
      'export function LocalBaseChip({ label, tone }: LocalBaseChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'shared-base.ts'),
    'export interface SharedBase {\n  tone?: string;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'SharedBaseChip.tsx'),
    "import type { SharedBase } from './shared-base';\n" +
      'export interface SharedBaseChipProps extends SharedBase {\n' +
      '  label: string;\n}\n' +
      'export function SharedBaseChip({ label, tone }: SharedBaseChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'TrailingBaseChip.tsx'),
    'type ChipBase = {\n  tone?: string;\n};\n' +
      'export type TrailingBaseChipProps = {\n' +
      '  label: string;\n} & ChipBase;\n' +
      'export function TrailingBaseChip({ label, tone }: TrailingBaseChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  // Utility/alias derivations of a readable named base
  // (Omit/Pick/Partial/plain alias, intersected with inline
  // members) are the common way a custom component reuses a
  // shared base; the brace-less declaration used to bail to the
  // invented common axes and drop label/tone (or admit internal).
  for (const [file, decl] of [
    ['OmitBaseChip', "export type OmitBaseChipProps = Omit<ChipBase, 'internal'>;"],
    ['PickBaseChip', "export type PickBaseChipProps = Pick<ChipBase, 'label' | 'tone'>;"],
    ['PartialBaseChip', 'export type PartialBaseChipProps = Partial<ChipBase>;'],
    [
      'OmitIntersectChip',
      "export type OmitIntersectChipProps = Omit<ChipBase, 'internal'> & { count?: number };",
    ],
    ['AliasBaseChip', 'export type AliasBaseChipProps = ChipBase;'],
  ] as const) {
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', `${file}.tsx`),
      'interface ChipBase {\n  label: string;\n  tone?: string;\n  internal?: boolean;\n}\n' +
        `${decl}\n` +
        `export function ${file}({ label, tone }: ${file}Props) {\n` +
        '  return <span data-tone={tone}>{label}</span>;\n}\n'
    );
  }
  // VariantProps<typeof cva(...)> is the standard shadcn-style
  // signature: the axes live in the cva config, so the whole
  // signature used to bail to the invented common axes and the
  // real label/tone/size were rejected. Union aliases, literal
  // Record keys, and ComponentProps<typeof Sibling> bailed the
  // same way.
  const cvaDef =
    "const chipVariants = cva('chip', {\n" +
    '  variants: {\n' +
    "    tone: { primary: 'a', danger: 'b' },\n" +
    "    size: { sm: 's', lg: 'l' },\n" +
    '  },\n' +
    "  defaultVariants: { tone: 'primary' },\n" +
    '});\n';
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'CvaChip.tsx'),
    cvaDef +
      'export interface CvaChipProps extends VariantProps<typeof chipVariants> {\n' +
      '  label: string;\n}\n' +
      'export function CvaChip({ label, tone, size }: CvaChipProps) {\n' +
      '  return <span data-tone={tone} data-size={size}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'CvaAliasChip.tsx'),
    cvaDef +
      'export type CvaAliasChipProps = VariantProps<typeof chipVariants> & {\n' +
      '  label: string;\n};\n' +
      'export function CvaAliasChip({ label, tone }: CvaAliasChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'UnionChip.tsx'),
    'export type UnionChipProps =\n' +
      "  | { label: string; tone?: 'a' }\n" +
      "  | { text: string; tone?: 'b' };\n" +
      'export function UnionChip(props: UnionChipProps) {\n' +
      "  return <span>{'label' in props ? props.label : props.text}</span>;\n}\n"
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'RecordChip.tsx'),
    "export type RecordChipProps = Record<'label' | 'tone', string>;\n" +
      'export function RecordChip({ label, tone }: RecordChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'WrappedChip.tsx'),
    'interface BaseChipProps {\n  label: string;\n  tone?: string;\n}\n' +
      'function BaseChip({ label, tone }: BaseChipProps) {\n' +
      '  return <span data-tone={tone}>{label}</span>;\n}\n' +
      'export type WrappedChipProps = ComponentProps<typeof BaseChip> & {\n' +
      '  count?: number;\n};\n' +
      'export function WrappedChip({ label, tone, count }: WrappedChipProps) {\n' +
      '  return <span data-tone={tone}>{label}{count}</span>;\n}\n'
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'AriaChip.tsx'),
    "import type * as React from 'react';\n" +
      'export interface AriaChipProps extends React.AriaAttributes, React.DOMAttributes<HTMLDivElement> {\n' +
      '  label: string;\n}\n' +
      'export function AriaChip({ label, ...rest }: AriaChipProps) {\n' +
      '  return <div {...rest}>{label}</div>;\n}\n'
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('auto-discovered component source props', () => {
  it('registers the real props instead of invented common axes', () => {
    const proj = createProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = buildAtomManifest(proj, registry);

    const priceTag = manifest.components.find((c) => c.id === 'price-tag');
    expect(priceTag?.props).toContain('label');
    expect(priceTag?.props).not.toContain('children');
    expect(priceTag?.props).not.toContain('variant');
    expect(priceTag?.props).not.toContain('size');
    expect(priceTag?.requiredProps).toEqual(['label']);
    expect(priceTag?.propTypes).toEqual({ label: 'string' });
    expect(priceTag?.exactProps).toBe(true);
    // The sibling component in the same file does not leak in.
    expect(priceTag?.props).not.toContain('text');
    expect(priceTag?.props).not.toContain('tone');

    // Unattributable multi-component file: no exact claim.
    const combo = manifest.components.find((c) => c.id === 'combo');
    expect(combo?.exactProps).toBeUndefined();
    expect(combo?.requiredProps).toBeUndefined();
    expect(priceTag?.planAxes).toEqual({
      variant: false,
      variable: false,
      componentType: false,
      status: false,
      sizes: [],
    });

    // HTML-attribute passthrough keeps the common props.
    const chip = manifest.components.find((c) => c.id === 'chip-button');
    expect(chip?.props).toContain('tone');
    expect(chip?.props).toContain('children');
    expect(chip?.exactProps).toBeUndefined();

    // Nested object members stay nested: no invented min/max props,
    // and they are not demanded as required top-level props.
    const gauge = manifest.components.find((c) => c.id === 'gauge');
    expect(gauge?.props).toContain('value');
    expect(gauge?.props).toContain('range');
    expect(gauge?.props).not.toContain('min');
    expect(gauge?.props).not.toContain('max');
    expect(gauge?.requiredProps).toEqual(['value']);
    expect(gauge?.propTypes?.value).toBe('number');
    expect(gauge?.propTypes?.range).toBeUndefined();
    expect(gauge?.exactProps).toBe(true);

    // Intersection-composed props make no exact claim: the real
    // member list is not fully in this file.
    const saleTag = manifest.components.find((c) => c.id === 'sale-tag');
    expect(saleTag?.exactProps).toBeUndefined();
    expect(saleTag?.requiredProps).toBeUndefined();

    // A real children prop opens the default slot.
    const note = manifest.components.find((c) => c.id === 'note-card');
    expect(note?.props).toContain('children');
    expect(note?.slots).toEqual(['default']);
    expect(note?.requiredProps).toEqual(['children']);

    // One-line members after the first are real props too, with
    // their requiredness intact.
    const stat = manifest.components.find((c) => c.id === 'stat-pill');
    expect(stat?.props).toContain('label');
    expect(stat?.props).toContain('count');
    expect(stat?.props).toContain('onSelect');
    expect(stat?.requiredProps).toEqual(['label', 'count']);
    expect(stat?.exactProps).toBe(true);

    // Method-style callback props register like function-typed ones.
    const menu = manifest.components.find((c) => c.id === 'menu-row');
    expect(menu?.props).toContain('onActivate');
    expect(menu?.props).toContain('onHover');
    expect(menu?.requiredProps).toEqual(['label', 'onActivate']);

    // Index-signature props make no exact claim.
    const dataRow = manifest.components.find((c) => c.id === 'data-row');
    expect(dataRow?.exactProps).toBeUndefined();
    expect(dataRow?.requiredProps).toBeUndefined();

    // Union props make no exact claim either: the second branch's
    // props are real usage, not unknown-prop, and the first
    // branch's label is not unconditionally required.
    const promo = manifest.components.find((c) => c.id === 'promo-tag');
    expect(promo?.exactProps).toBeUndefined();
    expect(promo?.requiredProps).toBeUndefined();

    // React-qualified HTMLAttributes keeps the real prop plus the
    // common passthrough props instead of falling back to the
    // invented axes alone.
    const reactChip = manifest.components.find((c) => c.id === 'react-chip');
    expect(reactChip?.props).toContain('tone');
    expect(reactChip?.props).toContain('children');
    expect(reactChip?.exactProps).toBeUndefined();

    // React-qualified PropsWithChildren registers title + children
    // and opens the default slot.
    const reactWrap = manifest.components.find((c) => c.id === 'react-wrap');
    expect(reactWrap?.props).toContain('title');
    expect(reactWrap?.props).toContain('children');
    expect(reactWrap?.slots).toEqual(['default']);
    expect(reactWrap?.requiredProps).toEqual(['title']);

    // Members after a brace-bearing string literal still register.
    const mark = manifest.components.find((c) => c.id === 'mark-tag');
    expect(mark?.props).toContain('glyph');
    expect(mark?.props).toContain('label');
    expect(mark?.requiredProps).toEqual(['glyph', 'label']);
    expect(mark?.exactProps).toBe(true);

    // Quoted hyphenated props register with their requiredness:
    // a plan may use aria-label, and omitting it is an error.
    const icon = manifest.components.find((c) => c.id === 'icon-tag');
    expect(icon?.props).toContain('aria-label');
    expect(icon?.props).toContain('data-testid');
    expect(icon?.props).toContain('label');
    expect(icon?.requiredProps).toEqual(['aria-label']);
    expect(icon?.exactProps).toBe(true);

    // Members after an apostrophe-bearing comment still register.
    const hint = manifest.components.find((c) => c.id === 'hint-tag');
    expect(hint?.props).toContain('hint');
    expect(hint?.props).toContain('tone');
    expect(hint?.requiredProps).toEqual(['hint']);
    expect(hint?.exactProps).toBe(true);

    // Inline parameter types are attributed to their own component:
    // the sibling's text and the helper's value/currency are not
    // InlineTag props, required or otherwise.
    const inline = manifest.components.find((c) => c.id === 'inline-tag');
    expect(inline?.props).toContain('label');
    expect(inline?.props).not.toContain('text');
    expect(inline?.props).not.toContain('tone');
    expect(inline?.props).not.toContain('value');
    expect(inline?.props).not.toContain('currency');
    expect(inline?.requiredProps).toEqual(['label']);
    expect(inline?.exactProps).toBe(true);

    // Destructured names are attributed the same way. Their props
    // types are imported from a file that does not exist here, so
    // the reading is partial: known names, no exact claim.
    const plain = manifest.components.find((c) => c.id === 'plain-tag');
    expect(plain?.props).toContain('label');
    expect(plain?.props).not.toContain('text');
    expect(plain?.exactProps).toBeUndefined();
    expect(plain?.partialProps).toBe(true);

    // Default values with braces do not hide the signature.
    const withDefaults = manifest.components.find((c) => c.id === 'default-tag');
    expect(withDefaults?.props).toContain('label');
    expect(withDefaults?.props).toContain('style');
    expect(withDefaults?.props).toContain('onClose');
    expect(withDefaults?.props).not.toContain('variant');
    expect(withDefaults?.requiredProps).toEqual(['label']);
    expect(withDefaults?.exactProps).toBe(true);

    // A comma inside a string default invents no prop.
    const sep = manifest.components.find((c) => c.id === 'sep-tag');
    expect(sep?.props).toContain('label');
    expect(sep?.props).toContain('tone');
    expect(sep?.props).not.toContain('b');
    expect(sep?.exactProps).toBe(true);

    // A nested destructure registers the top-level prop only.
    const user = manifest.components.find((c) => c.id === 'user-tag');
    expect(user?.props).toContain('user');
    expect(user?.props).toContain('label');
    expect(user?.props).not.toContain('name');
    expect(user?.requiredProps).toEqual(['user', 'label']);
    expect(user?.exactProps).toBe(true);

    // An imported props type is read from its file: tone registers
    // even though it is never destructured, and label's
    // requiredness comes from the declaration.
    const imported = manifest.components.find((c) => c.id === 'imported-tag');
    expect(imported?.props).toContain('label');
    expect(imported?.props).toContain('tone');
    expect(imported?.props).not.toContain('variant');
    expect(imported?.requiredProps).toEqual(['label']);
    expect(imported?.exactProps).toBe(true);

    // A non-destructured props parameter with an imported type
    // registers the same way instead of the invented axes.
    const propsOnly = manifest.components.find((c) => c.id === 'props-only-tag');
    expect(propsOnly?.props).toContain('label');
    expect(propsOnly?.props).toContain('tone');
    expect(propsOnly?.props).not.toContain('variant');
    expect(propsOnly?.requiredProps).toEqual(['label']);
    expect(propsOnly?.exactProps).toBe(true);

    // An unreadable external props type: known names only, partial,
    // no invented axes.
    const external = manifest.components.find((c) => c.id === 'external-tag');
    expect(external?.props).toContain('label');
    expect(external?.props).not.toContain('variant');
    expect(external?.props).not.toContain('size');
    expect(external?.exactProps).toBeUndefined();
    expect(external?.partialProps).toBe(true);
    expect(external?.planAxes).toEqual({
      variant: false,
      variable: false,
      componentType: false,
      status: false,
      sizes: [],
    });

    // Inline members intersected with an unread base keep their
    // requiredness without claiming the base was read.
    const intersect = manifest.components.find((c) => c.id === 'inline-intersect-tag');
    expect(intersect?.props).toContain('label');
    expect(intersect?.requiredProps).toEqual(['label']);
    expect(intersect?.exactProps).toBeUndefined();
    expect(intersect?.partialProps).toBe(true);

    // Omit<HTMLAttributes<...>, 'title'> (the submit scaffold's
    // shape) is still HTML-attribute passthrough: the redeclared
    // title and the component's own score register instead of the
    // invented common axes alone.
    const omitChip = manifest.components.find((c) => c.id === 'omit-chip');
    expect(omitChip?.props).toContain('title');
    expect(omitChip?.props).toContain('score');
    expect(omitChip?.props).toContain('children');
    expect(omitChip?.exactProps).toBeUndefined();

    const omitWrap = manifest.components.find((c) => c.id === 'omit-wrap');
    expect(omitWrap?.props).toContain('title');
    expect(omitWrap?.props).toContain('label');
    expect(omitWrap?.props).toContain('children');
    expect(omitWrap?.requiredProps).toEqual(['label']);
    expect(omitWrap?.exactProps).toBeUndefined();

    for (const id of ['native-chip', 'ref-chip', 'aria-chip']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).toContain('label');
      expect(chip?.props, id).toContain('children');
      expect(chip?.requiredProps, id).toEqual(['label']);
      expect(chip?.exactProps, id).toBeUndefined();
    }
    const nativeChip = manifest.components.find((c) => c.id === 'native-chip');
    expect(nativeChip?.props).toContain('score');

    for (const id of ['detailed-chip', 'svg-icon']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).toContain('label');
      expect(chip?.props, id).toContain('children');
      expect(chip?.requiredProps, id).toEqual(['label']);
      expect(chip?.exactProps, id).toBeUndefined();
    }
    // Pick registers only the picked keys, not full passthrough.
    const pickChip = manifest.components.find((c) => c.id === 'pick-chip');
    expect(pickChip?.props).toContain('label');
    expect(pickChip?.props).toContain('id');
    expect(pickChip?.props).toContain('className');
    expect(pickChip?.props).not.toContain('children');
    expect(pickChip?.requiredProps).toEqual(['label']);
    expect(pickChip?.exactProps).toBe(true);

    const refWrap = manifest.components.find((c) => c.id === 'ref-wrap');
    expect(refWrap?.props).toContain('label');
    expect(refWrap?.props).not.toContain('children');
    expect(refWrap?.requiredProps).toEqual(['label']);
    expect(refWrap?.exactProps).toBe(true);

    // Named bases (same file, sibling import, trailing
    // intersection) register their members alongside the own ones.
    for (const id of ['local-base-chip', 'shared-base-chip', 'trailing-base-chip']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).toContain('label');
      expect(chip?.props, id).toContain('tone');
      expect(chip?.props, id).not.toContain('children');
      expect(chip?.requiredProps, id).toEqual(['label']);
      expect(chip?.exactProps, id).toBe(true);
    }

    // Utility/alias derivations register the transformed base:
    // Omit drops internal, Pick keeps only the picked keys,
    // Partial makes label optional, the intersection adds count.
    for (const id of ['omit-base-chip', 'pick-base-chip', 'alias-base-chip']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).toContain('label');
      expect(chip?.props, id).toContain('tone');
      expect(chip?.requiredProps, id).toEqual(['label']);
      expect(chip?.exactProps, id).toBe(true);
    }
    for (const id of ['omit-base-chip', 'pick-base-chip']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).not.toContain('internal');
    }
    const partialChip = manifest.components.find((c) => c.id === 'partial-base-chip');
    expect(partialChip?.props).toContain('label');
    expect(partialChip?.requiredProps ?? []).toEqual([]);
    expect(partialChip?.exactProps).toBe(true);
    // VariantProps axes register alongside the own members; the
    // invented variant/status axes do not.
    for (const id of ['cva-chip', 'cva-alias-chip']) {
      const chip = manifest.components.find((c) => c.id === id);
      expect(chip?.props, id).toContain('label');
      expect(chip?.props, id).toContain('tone');
      expect(chip?.props, id).toContain('size');
      expect(chip?.props, id).not.toContain('variant');
      expect(chip?.props, id).not.toContain('status');
      expect(chip?.requiredProps, id).toEqual(['label']);
      expect(chip?.exactProps, id).toBe(true);
    }
    // Union alias: both branches known, none required, partial.
    const unionChip = manifest.components.find((c) => c.id === 'union-chip');
    expect(unionChip?.props).toContain('label');
    expect(unionChip?.props).toContain('text');
    expect(unionChip?.props).toContain('tone');
    expect(unionChip?.props).not.toContain('variant');
    expect(unionChip?.requiredProps ?? []).toEqual([]);
    expect(unionChip?.exactProps).toBeUndefined();
    expect(unionChip?.partialProps).toBe(true);
    // Literal Record keys are required members.
    const recordChip = manifest.components.find((c) => c.id === 'record-chip');
    expect(recordChip?.props).toContain('label');
    expect(recordChip?.props).toContain('tone');
    expect(recordChip?.requiredProps).toEqual(['label', 'tone']);
    expect(recordChip?.exactProps).toBe(true);
    // ComponentProps<typeof Sibling> reuses the sibling API.
    const wrappedChip = manifest.components.find((c) => c.id === 'wrapped-chip');
    expect(wrappedChip?.props).toContain('label');
    expect(wrappedChip?.props).toContain('tone');
    expect(wrappedChip?.props).toContain('count');
    expect(wrappedChip?.requiredProps).toEqual(['label']);
    expect(wrappedChip?.exactProps).toBe(true);

    const omitIntersect = manifest.components.find((c) => c.id === 'omit-intersect-chip');
    expect(omitIntersect?.props).toContain('label');
    expect(omitIntersect?.props).toContain('count');
    expect(omitIntersect?.props).not.toContain('internal');
    expect(omitIntersect?.requiredProps).toEqual(['label']);
    expect(omitIntersect?.exactProps).toBe(true);
  });

  it('plan validation accepts the real API and rejects invented props / missing required', () => {
    const proj = createProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = buildAtomManifest(proj, registry);

    const ok = validateCompositionRequest(
      { name: '가격', root: { component: 'price-tag', props: { label: '₩12,000' } } },
      manifest
    );
    expect(ok.report.errors).toEqual([]);
    expect(ok.report.ok).toBe(true);

    const missing = validateCompositionRequest(
      { name: '가격', root: { component: 'price-tag' } },
      manifest
    );
    expect(missing.report.ok).toBe(false);
    expect(missing.report.errors.map((e) => e.code)).toContain('missing-required-prop');

    const invented = validateCompositionRequest(
      {
        name: '가격',
        root: { component: 'price-tag', props: { label: 'x', variant: 'default', children: 'y' } },
      },
      manifest
    );
    expect(invented.report.ok).toBe(false);
    expect(invented.report.errors.map((e) => e.code)).toContain('unknown-prop');

    // Nested object members are not invented as top-level props:
    // a plan with only the real required prop validates, and the
    // invented min/max are rejected instead of demanded.
    const gaugeOk = validateCompositionRequest(
      { name: '게이지', root: { component: 'gauge', props: { value: 3 } } },
      manifest
    );
    expect(gaugeOk.report.errors).toEqual([]);
    const gaugeInvented = validateCompositionRequest(
      { name: '게이지', root: { component: 'gauge', props: { value: 3, min: 0, max: 10 } } },
      manifest
    );
    expect(gaugeInvented.report.ok).toBe(false);
    expect(gaugeInvented.report.errors.map((e) => e.code)).toContain('unknown-prop');

    // Recorded primitive types are enforced: a string for
    // `value: number` used to pass and generate JSX that does not
    // compile, even though the manifest knew the type.
    const gaugeWrongType = validateCompositionRequest(
      { name: '게이지', root: { component: 'gauge', props: { value: '3' } } },
      manifest
    );
    expect(gaugeWrongType.report.ok).toBe(false);
    expect(gaugeWrongType.report.errors).toContainEqual(
      expect.objectContaining({ path: 'root.props.value', code: 'invalid-prop-value' })
    );
    const labelWrongType = validateCompositionRequest(
      { name: '가격', root: { component: 'price-tag', props: { label: true } } },
      manifest
    );
    expect(labelWrongType.report.ok).toBe(false);
    expect(labelWrongType.report.errors.map((e) => e.code)).toContain('invalid-prop-value');

    // Required children are satisfied by child nodes.
    const withChild = validateCompositionRequest(
      {
        name: '메모',
        root: {
          component: 'note-card',
          children: [{ component: 'price-tag', props: { label: '₩1,000' } }],
        },
      },
      manifest
    );
    expect(withChild.report.errors).toEqual([]);
    expect(withChild.report.ok).toBe(true);

    // Imported props type: the non-destructured tone is usable and
    // the required label is enforced.
    const importedOk = validateCompositionRequest(
      {
        name: '가져온',
        root: { component: 'imported-tag', props: { label: 'x', tone: 'warm' } },
      },
      manifest
    );
    expect(importedOk.report.errors).toEqual([]);
    const importedMissing = validateCompositionRequest(
      { name: '가져온', root: { component: 'imported-tag', props: { tone: 'warm' } } },
      manifest
    );
    expect(importedMissing.report.ok).toBe(false);
    expect(importedMissing.report.errors.map((e) => e.code)).toContain(
      'missing-required-prop'
    );

    // Partial signature: the known label works, an invented variant
    // does not pass as if the unread type declared it.
    const externalOk = validateCompositionRequest(
      { name: '외부', root: { component: 'external-tag', props: { label: 'x' } } },
      manifest
    );
    expect(externalOk.report.errors).toEqual([]);
    const externalInvented = validateCompositionRequest(
      {
        name: '외부',
        root: { component: 'external-tag', props: { label: 'x', variant: 'default' } },
      },
      manifest
    );
    expect(externalInvented.report.ok).toBe(false);

    // VariantProps component: real axes validate, the invented
    // variant axis and a missing label do not.
    const cvaOk = validateCompositionRequest(
      {
        name: '칩',
        root: { component: 'cva-chip', props: { label: 'x', tone: 'danger', size: 'lg' } },
      },
      manifest
    );
    expect(cvaOk.report.errors).toEqual([]);
    const cvaInvented = validateCompositionRequest(
      { name: '칩', root: { component: 'cva-chip', props: { label: 'x', variant: 'default' } } },
      manifest
    );
    expect(cvaInvented.report.ok).toBe(false);
    expect(cvaInvented.report.errors.map((e) => e.code)).toContain('unknown-prop');
    const cvaMissing = validateCompositionRequest(
      { name: '칩', root: { component: 'cva-chip', props: { tone: 'danger' } } },
      manifest
    );
    expect(cvaMissing.report.ok).toBe(false);
    expect(cvaMissing.report.errors.map((e) => e.code)).toContain(
      'missing-required-prop'
    );
  });
});
