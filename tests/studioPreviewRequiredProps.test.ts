import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildComponentPreviewHtml } from '../src/componentPreviewBundler';

describe('studio preview required props', () => {
  it('seeds recorded required props so a local component previews instead of crashing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preview-required-'));
    fs.mkdirSync(path.join(dir, 'src', 'components'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'consumer' }));
    fs.writeFileSync(
      path.join(dir, 'src', 'components', 'PriceTag.tsx'),
      [
        'export interface PriceTagProps {',
        '  title: string;',
        '  price: number;',
        '  soldOut: boolean;',
        "  tone: 'hot' | 'cold';",
        '  items: string[];',
        '  onPick: (id: string) => void;',
        '}',
        'export function PriceTag({ title, price, tone, items, onPick }: PriceTagProps) {',
        '  return <button onClick={() => onPick(title)} data-tone={tone}>',
        '    {title} {price.toLocaleString()} {items.map((item) => <span key={item}>{item}</span>)}',
        '  </button>;',
        '}',
        '',
      ].join('\n')
    );
    const preview = buildComponentPreviewHtml(dir, 'price-tag', {
      sourcePath: 'src/components/PriceTag.tsx',
      exportName: 'PriceTag',
      requiredProps: ['title', 'price', 'soldOut', 'tone', 'items', 'onPick'],
      propTypes: { title: 'string', price: 'number', soldOut: 'boolean' },
      propOptions: { tone: ['hot', 'cold'] },
      nonScalarProps: { items: 'array', onPick: 'callback' },
    } as never);
    expect(preview).not.toBeNull();
    // The preview host must receive a value for every recorded required
    // prop; without them price/items are undefined and the error
    // boundary blames a missing Provider for a healthy component.
    expect(preview!.html).toContain('price: 1');
    expect(preview!.html).toContain('soldOut: false');
    expect(preview!.html).toContain('tone: "hot"');
    expect(preview!.html).toContain('items: []');
    expect(preview!.html).toMatch(/onPick: \(\) => \{/);
  });
});
