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

// Placeholder for a required prop the manifest names but does not type.
// Numeric-sounding props get a number (plan validation rejects a string
// for the known numeric props, e.g. a gauge's required `value`); every
// other required prop gets example text, matching the validation
// suggestion. `children` is handled by the slot/text logic below.
const NUMERIC_REQUIRED_PROPS: Record<string, number> = {
  value: 70,
  count: 1,
  current: 1,
  currentPage: 1,
  totalPages: 3,
  max: 100,
  min: 0,
  step: 1,
  duration: 4000,
};

function exampleNode(component: ManifestComponent): CompositionNode {
  const props: Record<string, string | number | boolean> = {};
  // Auto-discovered local components register exact props and planAxes
  // with every design axis off; assuming the built-in variant/status
  // axes (or a children text prop) made their examples fail validation,
  // which broke MCP get_component_spec for every component id. Only
  // axes the component really implements go into the example.
  const exact = Boolean(component.exactProps || component.partialProps);
  const supportsVariant = component.planAxes?.variant ?? !exact;
  const supportsStatus = component.planAxes?.status ?? !exact;
  // A declared literal-union prop type wins over the registry axis
  // list: variant: 'filled' | 'outline' with variants ['default']
  // would otherwise exemplify variant="default", which the literal
  // validation then rejects and MCP spec lookup throws.
  const axisOption = (
    axis: string,
    values: string[],
    preferNonDefault = false
  ): string | undefined => {
    const declared = component.propOptions?.[axis];
    if (Array.isArray(declared) && declared.length > 0) return String(declared[0]);
    return preferNonDefault
      ? values.find((v) => v !== 'default') ?? values[0]
      : values[0];
  };
  const variant = supportsVariant
    ? axisOption('variant', component.variants, true)
    : undefined;
  if (variant) props.variant = variant;
  // Only a real componentType prop with a non-generic value; the manifest
  // registers placeholder types for components that take none, and
  // validation now rejects those instead of codegen dropping them.
  const type = componentSupportsComponentType(component)
    ? component.types.find((t) => !GENERIC_COMPONENT_TYPES.has(t))
    : undefined;
  if (type) props.componentType = type;
  const status = supportsStatus ? axisOption('status', component.statuses) : undefined;
  if (status) props.status = status;
  // Only components with a real size prop get one; the manifest lists
  // size generically, but validation now rejects it where unsupported.
  const sizes = componentPlanSizes(component);
  if (sizes) props.size = sizes.includes('md') ? 'md' : sizes[0];
  for (const required of component.requiredProps ?? []) {
    if (required === 'children' || props[required] !== undefined) continue;
    // Non-scalar required props (array/callback/object) cannot be
    // carried by the example plan; codegen fills the placeholder.
    if (component.nonScalarProps?.[required]) continue;
    // A recorded primitive type beats the name heuristic: a required
    // `price: number` / `soldOut: boolean` filled with example text
    // produced copy-paste code that does not compile.
    const declaredOptions = component.propOptions?.[required];
    const declaredRaw = component.propTypes?.[required];
    const declared = Array.isArray(declaredRaw) ? declaredRaw[0] : declaredRaw;
    props[required] =
      Array.isArray(declaredOptions) && declaredOptions.length > 0
        ? declaredOptions[0]
        : declared === 'number'
          ? NUMERIC_REQUIRED_PROPS[required] ?? 1
          : declared === 'boolean'
            ? false
            : declared === 'string'
              ? '예시'
              : NUMERIC_REQUIRED_PROPS[required] ?? '예시';
  }

  const node: CompositionNode = { component: component.id, props };
  if (component.slots.includes('default')) {
    node.children = [
      { component: 'badge', props: { variant: 'success', children: '예시' } },
      { component: 'button', props: { variant: 'primary', children: '확인' } },
    ];
  } else if (!exact || (component.props ?? []).includes('children')) {
    props.children = component.name.split('(')[0].trim() || component.id;
  }
  if (component.tokenRefs.length > 0) node.tokenRefs = [component.tokenRefs[0]];
  return node;
}

export function buildComponentExample(
  manifest: AtomManifest,
  component: ManifestComponent
): ComponentExample {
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
}

export function buildComponentExamples(manifest: AtomManifest): ComponentExample[] {
  return [...manifest.components]
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((component) => buildComponentExample(manifest, component));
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
