import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// applyThemeById returns overwrittenSemantic (semantic edits the active
// preset was already covering, reverted to the preset value by the apply).
// The CLI theme command and MCP apply_theme report them, but the Gateway
// Hub and both floating theme UIs discarded the field and showed a plain
// success, so a designer whose semantic edit was reverted never learned
// it happened.
const gateway = readFileSync(
  join(process.cwd(), 'components/studio/workspace/GatewayHubWorkspace.tsx'),
  'utf8'
);
const floating = readFileSync(
  join(process.cwd(), 'src/themeFloatingServer.ts'),
  'utf8'
);

describe('theme apply overwritten semantic report', () => {
  it('gateway hub surfaces overwrittenSemantic from the apply response', () => {
    expect(gateway).toContain('overwrittenSemantic');
    expect(gateway).toContain('gatewayThemeOverwritten');
  });

  it('floating widget and page surface overwrittenSemantic', () => {
    const mentions = floating.match(/overwrittenSemantic/g) ?? [];
    // declaration + return + both UI handlers
    expect(mentions.length).toBeGreaterThanOrEqual(4);
    expect(floating).toContain('out.overwrittenSemantic');
  });

  it('gateway warning copy exists in ko/en/ja', () => {
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = readFileSync(
        join(process.cwd(), 'messages', `${locale}.json`),
        'utf8'
      );
      expect(messages).toContain('"gatewayThemeOverwritten"');
    }
  });
});
