// Installed-component and tsconfig @/* alias checks for generated React code.
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../atomManifest';
import { isAddInstallableComponent } from '../componentDeps';
import { stripUtf8Bom } from '../../../packages/figma-plugin/src/strictJson';

export function missingInstalledComponents(plan: CompositionPlan, manifest: AtomManifest): string[] {
  const used = new Set<string>();
  const walk = (node: CompositionNode) => {
    used.add(node.component);
    for (const child of node.children ?? []) walk(child);
    for (const slotNodes of Object.values(node.slots ?? {})) for (const child of slotNodes) walk(child);
  };
  walk(plan.root);
  return [...used]
    .filter((id) => manifest.components.find((c) => c.id === id)?.installed === false)
    .sort();
}

/**
 * Warning lines for plan components whose source file is not installed.
 * Built-in components get the exact `add` command; custom components
 * (registered in the SSOT but not add-installable) get their source
 * path to restore instead — `add <custom-id>` only errors.
 */
export function formatMissingComponentWarnings(
  plan: CompositionPlan,
  manifest: AtomManifest,
  locale: 'en' | 'ko',
): string[] {
  const missing = missingInstalledComponents(plan, manifest);
  const installable = missing.filter(isAddInstallableComponent);
  const custom = missing.filter((id) => !isAddInstallableComponent(id));
  const lines: string[] = [];
  if (installable.length > 0) {
    lines.push(locale === 'ko'
      ? `⚠️ 아직 설치되지 않은 컴포넌트: ${installable.join(', ')} — 먼저 실행하세요: npx atomsystem add ${installable.join(' ')}`
      : `⚠️ Not installed yet: ${installable.join(', ')} — run: npx atomsystem add ${installable.join(' ')}`);
  }
  for (const id of custom) {
    const sourcePath = manifest.components.find((c) => c.id === id)?.sourcePath ?? `components/ui/${id}.tsx`;
    lines.push(locale === 'ko'
      ? `⚠️ 커스텀 컴포넌트 소스가 없습니다: ${id} — ${sourcePath} 파일을 복원하세요 (add로는 설치할 수 없습니다)`
      : `⚠️ Custom component source missing: ${id} — restore ${sourcePath} (not installable via add)`);
  }
  return lines;
}

export type AtAliasStatus = 'ok' | 'missing' | 'wrong-target';

/** Exact tsconfig fragment that makes the generated `@/components/ui/*` imports resolve. */
export const AT_ALIAS_FIX = '"compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] } }';

function normalizeConfigPath(value: string): string {
  const segments: string[] = [];
  for (const segment of value.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '*') continue;
    if (segment === '..') segments.pop();
    else segments.push(segment);
  }
  return segments.join('/');
}

/**
 * Whether a tsconfig/jsconfig maps `@/*` to the project root, which is
 * where init installs `components/ui`. A fresh init creates no tsconfig,
 * and the common Next.js `src/` layout maps `@/*` to `./src/*`; in both
 * cases the generated imports fail with TS2307 and no hint why, so the
 * CLI must check before emitting code that cannot compile as-is.
 */
export function atAliasStatus(configText: string | null | undefined): AtAliasStatus {
  if (!configText) return 'missing';
  let parsed: { compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } } | null = null;
  try {
    // tsconfig is JSONC: strip comments and trailing commas before parsing.
    const json = stripUtf8Bom(configText)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1')
      .replace(/,\s*([}\]])/g, '$1');
    parsed = JSON.parse(json);
  } catch { /* fall through to the regex probe below */ }
  let targets = parsed?.compilerOptions?.paths?.['@/*'];
  let baseUrl = parsed?.compilerOptions?.baseUrl ?? '.';
  if (!targets) {
    const match = configText.match(/"@\/\*"\s*:\s*\[\s*"([^"]+)"/);
    if (!match) return 'missing';
    targets = [match[1]];
    baseUrl = configText.match(/"baseUrl"\s*:\s*"([^"]+)"/)?.[1] ?? '.';
  }
  const resolvesToRoot = targets.some(
    (target) => normalizeConfigPath(`${baseUrl}/${target}`) === '',
  );
  return resolvesToRoot ? 'ok' : 'wrong-target';
}

/** Emits a self-contained React component module from a validated plan. */
