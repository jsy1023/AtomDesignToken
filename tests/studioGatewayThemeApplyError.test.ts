import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf-8');

// Gateway Hub "기본 테마로 저장" writes the default theme into the SSOT.
// Every sibling gateway action (mcp, refresh-manifest, dtcg, feedback)
// surfaces server/network failure in the status line; applyTheme used to
// swallow both, so a rejected save looked like nothing happened.
describe('Gateway Hub theme apply failure is visible', () => {
  const src = read('components/studio/workspace/GatewayHubWorkspace.tsx');
  const applyTheme = src.slice(src.indexOf('const applyTheme'), src.indexOf('const sectionClass'));

  it('throws on a success:false response instead of ignoring it', () => {
    expect(applyTheme).toContain('if (!data.success) throw');
  });

  it('shows the failure in the action status line', () => {
    expect(applyTheme).toContain('catch');
    expect(applyTheme).toContain('setActionStatus');
  });

  it('confirms a successful save in the same status line', () => {
    expect(applyTheme).toContain("t('gatewayThemeApplied')");
  });

  it('has the success message in all three locales', () => {
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = JSON.parse(read(`messages/${locale}.json`));
      const flat = JSON.stringify(messages);
      expect(flat).toContain('"gatewayThemeApplied"');
    }
  });
});
