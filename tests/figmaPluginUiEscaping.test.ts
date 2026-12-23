import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ui = readFileSync('packages/figma-plugin/src/ui.html', 'utf8');

// Registry/manifest data comes from the designer's project files (a cloned
// tokens.json / atom.manifest.json served by the local studio). Interpolating
// those fields into innerHTML unescaped lets a crafted token/theme/component/
// template name run script in the plugin UI, which can postMessage sync and
// assembly commands to the plugin main thread and mutate the Figma document.
describe('figma plugin UI escaping', () => {
  it('defines an escHtml helper that neutralizes markup and attribute breakouts', () => {
    const match = ui.match(/function escHtml\(value\) \{[\s\S]*?\n    \}/);
    expect(match).not.toBeNull();
    const escHtml = new Function(`${match![0]}; return escHtml;`)() as (
      value: unknown,
    ) => string;
    expect(escHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
    expect(escHtml(`a & b 'c'`)).toBe('a &amp; b &#39;c&#39;');
    expect(escHtml(null)).toBe('');
    expect(escHtml(undefined)).toBe('');
  });

  it('escapes every registry/manifest field interpolated into innerHTML', () => {
    // log()/textContent/title interpolations are not HTML sinks; only the
    // innerHTML template fields below are pinned, each through escHtml.
    for (const pinned of [
      '${escHtml(val)}',
      '${escHtml(st.paletteId)}',
      '${escHtml(st.id)}',
      '${escHtml(st.name)}',
      '${escHtml(item.value.slice(0, 7))}',
      '${escHtml(item.value)}',
      "${escHtml(item.id.replace('--atom-', ''))}",
      "${escHtml(item.name || '')}",
      '${escHtml(txtVal)}',
      "${escHtml(th.mode || 'light')}",
      '${escHtml(th.name)}',
      '${escHtml(th.description || th.id)}',
      '${escHtml(c.id)}',
      '${escHtml(t.id)}',
      '${escHtml(t.name || t.id)}',
    ]) {
      expect(ui).toContain(pinned);
    }
  });
});
