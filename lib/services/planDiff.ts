export interface PlanDiffEntry {
  path: string;
  kind: 'added' | 'removed' | 'changed';
  before?: unknown;
  after?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nodeLabel(value: unknown): string {
  if (isRecord(value) && typeof value.component === 'string') return value.component;
  return '';
}

function diffValue(path: string, before: unknown, after: unknown, out: PlanDiffEntry[]): void {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  if (Array.isArray(before) && Array.isArray(after)) {
    const max = Math.max(before.length, after.length);
    for (let i = 0; i < max; i += 1) {
      const label = nodeLabel(after[i]) || nodeLabel(before[i]);
      const childPath = `${path}[${i}]${label ? `(${label})` : ''}`;
      if (i >= before.length) out.push({ path: childPath, kind: 'added', after: after[i] });
      else if (i >= after.length) out.push({ path: childPath, kind: 'removed', before: before[i] });
      else diffValue(childPath, before[i], after[i], out);
    }
    return;
  }
  if (isRecord(before) && isRecord(after)) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
    for (const key of keys) {
      const childPath = path ? `${path}.${key}` : key;
      if (!(key in before)) out.push({ path: childPath, kind: 'added', after: after[key] });
      else if (!(key in after)) out.push({ path: childPath, kind: 'removed', before: before[key] });
      else diffValue(childPath, before[key], after[key], out);
    }
    return;
  }
  out.push({ path: path || '$', kind: 'changed', before, after });
}

export function diffCompositionPlans(before: unknown, after: unknown): PlanDiffEntry[] {
  const out: PlanDiffEntry[] = [];
  diffValue('', before, after, out);
  return out;
}

function short(value: unknown): string {
  const text = JSON.stringify(value);
  return text && text.length > 80 ? `${text.slice(0, 77)}...` : String(text);
}

export function formatPlanDiffLines(entries: PlanDiffEntry[]): string[] {
  if (entries.length === 0) return ['✅ plan 동일 (차이 없음)'];
  const lines = [`🔍 plan 차이 ${entries.length}건`];
  for (const entry of entries) {
    if (entry.kind === 'added') lines.push(`  + ${entry.path}: ${short(entry.after)}`);
    else if (entry.kind === 'removed') lines.push(`  - ${entry.path}: ${short(entry.before)}`);
    else lines.push(`  ~ ${entry.path}: ${short(entry.before)} → ${short(entry.after)}`);
  }
  return lines;
}
