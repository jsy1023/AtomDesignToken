import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { ROLE_GUIDES } from '../lib/roleOnboarding';

describe('role onboarding', () => {
  it('covers designer, developer, and non-designer in ko/en/ja', () => {
    expect(ROLE_GUIDES.map((r) => r.id)).toEqual(['designer', 'developer', 'non-designer']);
    for (const role of ROLE_GUIDES) {
      for (const locale of ['ko', 'en', 'ja'] as const) {
        expect(role.title[locale].length).toBeGreaterThan(0);
        expect(role.steps[locale]).toHaveLength(4);
      }
    }
  });

  it('guide page and sidebar link the role section; docs mirror it', () => {
    const page = fs.readFileSync(path.join(process.cwd(), 'app/[locale]/guide/page.tsx'), 'utf-8');
    expect(page).toContain('GuideRoleOnboarding');
    expect(page).toContain('id="role-onboarding"');
    const sidebar = fs.readFileSync(path.join(process.cwd(), 'components/guide/GuideDocsSidebar.tsx'), 'utf-8');
    expect(sidebar).toContain("id: 'role-onboarding'");
    const docs = fs.readFileSync(path.join(process.cwd(), 'docs/role-onboarding.md'), 'utf-8');
    for (const heading of ['## Designer', '## Developer', '## Non-designer']) {
      expect(docs).toContain(heading);
    }
  });
});
