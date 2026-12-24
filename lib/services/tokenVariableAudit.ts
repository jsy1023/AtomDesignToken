// SSOT token variable audit: each CSS variable the compiler emits into
// :root must be declared by exactly one token leaf.
//
// Copy-pasting a token leaf and forgetting to rename `variable` used to
// pass every gate: blue.700 declaring --atom-palette-blue-600 compiled
// to two declarations in :root, the later one silently won, and the
// primary color changed everywhere while `check` and the Figma
// variables export stayed green. Scope mirrors the compiler's :root
// emission — string-$value leaves under palette and theme.semantic.
// Composite (object $value) leaves are excluded: the compiler already
// gives the first emission precedence there on purpose.

export interface DuplicateTokenVariable {
  /** CSS variable declared more than once, e.g. --atom-palette-blue-600 */
  variable: string;
  /** Dotted token paths declaring it, in document order */
  locations: string[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function findDuplicateTokenVariables(ssot: unknown): DuplicateTokenVariable[] {
  if (!isRecord(ssot)) return [];
  const locationsByVariable = new Map<string, string[]>();
  const walk = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string' && typeof node.$value === 'string') {
      const locations = locationsByVariable.get(node.variable) ?? [];
      locations.push(trail.join('.'));
      locationsByVariable.set(node.variable, locations);
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      walk(child, [...trail, key]);
    }
  };
  walk(ssot.palette, ['palette']);
  const theme = isRecord(ssot.theme) ? ssot.theme : {};
  walk(theme.semantic, ['theme', 'semantic']);
  return [...locationsByVariable.entries()]
    .filter(([, locations]) => locations.length > 1)
    .map(([variable, locations]) => ({ variable, locations }));
}

export function formatDuplicateTokenVariableLines(issues: DuplicateTokenVariable[]): string[] {
  return issues.map((issue) =>
    `${issue.variable}: ${issue.locations.join(', ')} 가 같은 CSS 변수를 선언해 뒤 선언이 앞 선언을 조용히 덮어씁니다`);
}

export interface InvalidTokenVariable {
  /** Dotted token path whose CSS variable is missing or malformed */
  location: string;
  /** The offending variable value, or null when absent/not a string */
  variable: string | null;
}

const CSS_VARIABLE_NAME = /^--[A-Za-z0-9_-]+$/;

/**
 * Every palette/semantic leaf must name the CSS variable it compiles
 * to. A deleted or malformed `variable` used to pass every gate:
 * build:tokens emitted CSS without the token (or failed only at
 * compile time), `check` stayed green once manifest/instructions
 * regenerated around it, and the Figma export silently dropped the
 * token — the designer's primary color vanished from CSS and Figma
 * while everything reported success. Composite (object $value)
 * leaves are included: they emit a shorthand variable too.
 */
export function findInvalidTokenVariables(ssot: unknown): InvalidTokenVariable[] {
  if (!isRecord(ssot)) return [];
  const issues: InvalidTokenVariable[] = [];
  const walk = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node) {
      const variable = typeof node.variable === 'string' ? node.variable : null;
      if (variable === null || !CSS_VARIABLE_NAME.test(variable)) {
        issues.push({ location: trail.join('.'), variable });
      }
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      walk(child, [...trail, key]);
    }
  };
  walk(ssot.palette, ['palette']);
  const theme = isRecord(ssot.theme) ? ssot.theme : {};
  walk(theme.semantic, ['theme', 'semantic']);
  return issues;
}

export function formatInvalidTokenVariableLines(issues: InvalidTokenVariable[]): string[] {
  return issues.map((issue) =>
    issue.variable === null
      ? `${issue.location}: CSS 변수(variable)가 없어 컴파일·Figma 내보내기에서 토큰이 조용히 사라집니다`
      : `${issue.location}: CSS 변수명 "${issue.variable}"이(가) --custom-property 형식이 아닙니다`);
}
