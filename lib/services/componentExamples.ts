// Component usage examples generated from the manifest: for every
// registered component, a validated composition-plan example (built from
// its registered props/variants/types/statuses/slots) plus the React JSX
// the plan codegen emits for it. docs/component-examples.md is rendered
// from this module and a test keeps the file in sync, so examples cannot
// drift from the registry.

import {
  componentPlanSizes,
  componentSupportsComponentType,
  GENERIC_COMPONENT_TYPES,
  validateCompositionRequest,
  type CompositionNode,
  type CompositionPlan,
} from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest, ManifestComponent } from './atomManifest';
import { planToReactCode } from './planCodegen';

export interface ComponentExample {
  id: string;
  name: string;
  plan: CompositionPlan;
  reactCode: string;
  props: string[];
  variants: string[];
  types: string[];
  statuses: string[];
  slots: string[];
}

function exampleNode(component: ManifestComponent): CompositionNode {
  const props: Record<string, string> = {};
  const variant = component.variants.find((v) => v !== 'default') ?? component.variants[0];
  if (variant) props.variant = variant;
  // Only a real componentType prop with a non-generic value; the manifest
  // registers placeholder types for components that take none, and
  // validation now rejects those instead of codegen dropping them.
  const type = componentSupportsComponentType(component)
    ? component.types.find((t) => !GENERIC_COMPONENT_TYPES.has(t))
    : undefined;
  if (type) props.componentType = type;
  if (component.statuses.length > 0) props.status = component.statuses[0];
  // Only components with a real size prop get one; the manifest lists
  // size generically, but validation now rejects it where unsupported.
  const sizes = componentPlanSizes(component);
  if (sizes) props.size = sizes.includes('md') ? 'md' : sizes[0];

  const node: CompositionNode = { component: component.id, props };
  if (component.slots.includes('default')) {
    node.children = [
      { component: 'badge', props: { variant: 'success', children: '예시' } },
      { component: 'button', props: { variant: 'primary', children: '확인' } },
    ];
  } else {
    props.children = component.name.split('(')[0].trim() || component.id;
  }
  if (component.tokenRefs.length > 0) node.tokenRefs = [component.tokenRefs[0]];
  return node;
}

export function buildComponentExamples(manifest: AtomManifest): ComponentExample[] {
  return [...manifest.components]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((component) => {
      const request = {
        id: `example-${component.id}`,
        name: `${component.name} example`,
        root: exampleNode(component),
      };
      const { plan, report } = validateCompositionRequest(request, manifest);
      if (!plan || !report.ok) {
        throw new Error(
          `generated example for ${component.id} does not validate: ${report.errors.map((e) => `${e.path} ${e.message}`).join('; ')}`
        );
      }
      return {
        id: component.id,
        name: component.name,
        plan,
        reactCode: planToReactCode(plan, manifest),
        props: component.props ?? [],
        variants: component.variants ?? [],
        types: component.types ?? [],
        statuses: component.statuses ?? [],
        slots: component.slots ?? [],
      };
    });
}

export function renderComponentExamplesMarkdown(manifest: AtomManifest): string {
  const examples = buildComponentExamples(manifest);
  const lines: string[] = [
    '# Component Usage Examples (컴포넌트 사용 예시)',
    '',
    'Generated from `atom.manifest.json` by `lib/services/componentExamples.ts`;',
    '`tests/componentExamples.test.ts` keeps this file in sync and validates',
    'every example plan against the manifest. Do not edit by hand — change the',
    'registry/manifest and regenerate.',
    '',
    `Manifest contentHash: \`${manifest.contentHash}\` · Components: ${examples.length}`,
    '',
  ];
  for (const example of examples) {
    lines.push(`## ${example.name} (\`${example.id}\`)`, '');
    lines.push(`- props: ${example.props.map((p) => `\`${p}\``).join(', ') || '-'}`);
    lines.push(`- variants: ${example.variants.join(', ') || '-'}`);
    lines.push(`- types: ${example.types.join(', ') || '-'}`);
    lines.push(`- statuses: ${example.statuses.join(', ') || '-'}`);
    lines.push(`- slots: ${example.slots.join(', ') || '-'}`, '');
    lines.push('Composition plan:', '', '```json', JSON.stringify(example.plan, null, 2), '```', '');
    lines.push('React:', '', '```tsx', example.reactCode.trimEnd(), '```', '');
  }
  return lines.join('\n');
}
