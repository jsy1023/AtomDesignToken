import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// The status dot sits at the avatar's bottom-end corner, but .atom-avatar
// had overflow:hidden + border-radius:50%, so the circle clipped most of
// the dot (its center falls outside the circle at every size) and only a
// crescent showed. The HTML codegen also emitted the dot without its
// atom-avatar-status-<state> color class, so generated HTML dots were
// transparent. The clip belongs on the image/fallback, not the wrapper.
describe('Avatar status dot is not clipped or transparent', () => {
  const css = fs.readFileSync(
    path.join(REPO, 'css/base/surfaces.css'),
    'utf-8',
  );
  const rule = (selector: string) =>
    css.match(new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

  it('wrapper does not clip the corner dot', () => {
    expect(rule('.atom-avatar')).not.toContain('overflow: hidden');
  });

  it('image and fallback carry the circular clip themselves', () => {
    expect(rule('.atom-avatar-img')).toContain('border-radius: 50%');
    expect(rule('.atom-avatar-fallback')).toContain('border-radius: 50%');
  });

  it('html codegen emits the status color class', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'avatar-presence',
        root: {
          component: 'container',
          children: [
            { component: 'avatar', props: { fallback: '정', presence: 'online' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-avatar-status atom-avatar-status-online');
  });
});
