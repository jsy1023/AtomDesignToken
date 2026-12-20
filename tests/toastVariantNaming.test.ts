import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Toast } from '../components/ui/Toast';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// The manifest/CSS register the undo toast as `action-undo`, but the React
// prop only accepted `action`: plan validation passed, then codegen silently
// dropped the variant (default info look) and direct `variant="action"`
// rendered a class with no CSS. One canonical name, legacy alias kept.
describe('toast action-undo variant naming', () => {
  it('manifest registers action-undo and the CSS class exists', () => {
    const toast = manifest.components.find((c) => c.id === 'toast');
    expect(toast?.variants).toContain('action-undo');
    const css = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    expect(css).toContain('.atom-toast--action-undo');
  });

  it('renders the registered class for action-undo and the legacy action alias', () => {
    for (const variant of ['action-undo', 'action'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(Toast, { variant, title: '삭제했어요' }),
      );
      expect(html).toContain('atom-toast--action-undo');
      expect(html).toContain('data-variant="action-undo"');
      expect(html).not.toContain('atom-toast--action ');
    }
  });

  it('plan --code keeps the validated action-undo variant instead of dropping it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'toast-undo',
        name: 'Toast undo',
        root: {
          component: 'toast',
          // No componentType: generic placeholders (default-type) are
          // rejected by plan validation since the axis-support fix.
          props: { variant: 'action-undo', children: '삭제했어요' },
        },
      },
      manifest,
    );
    expect(report.ok).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('variant="action-undo"');
  });
});
