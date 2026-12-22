// Pattern audit (plan field id escaping, HTML/Vue): the previous cycle
// made a form control's plan id win over the generated atom-field-N in
// static markup, but the new fieldId paths interpolate it unescaped —
// id, label for, message id, and aria-describedby. Every other
// attribute in the emitter goes through escapeJsxAttr, so a plan id
// containing a quote (validation only checks it is a string) breaks
// out of the attribute in exactly the --no-tailwind homepage output:
// id="x" onclick="..." is attribute injection, not an anchor.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const HOSTILE_ID = 'email" onclick="alert(1)';

function validPlan() {
  const { plan, report } = validateCompositionRequest({
    id: 'escape-demo',
    name: 'Escape demo',
    root: {
      component: 'section',
      props: { 'aria-label': '가입' },
      children: [
        {
          component: 'input',
          props: {
            id: HOSTILE_ID, label: '이메일', name: 'email',
            inputType: 'email', error: '형식이 올바르지 않습니다',
          },
        },
      ],
    },
  }, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan form field id is escaped in HTML/Vue codegen', () => {
  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s never emits the raw quote from a plan id', (_format, emit) => {
    const code = emit(validPlan(), manifest);
    expect(code).not.toContain('onclick="alert(1)"');
    expect(code).toContain('id="email&quot; onclick=&quot;alert(1)"');
    expect(code).toContain('for="email&quot; onclick=&quot;alert(1)"');
    expect(code).toContain('aria-describedby="email&quot; onclick=&quot;alert(1)-message"');
    expect(code).toContain('id="email&quot; onclick=&quot;alert(1)-message"');
  });
});
