// Plan spelling for choice options (Select/Combobox/Radio/ToggleGroup).
//
// Plan props are scalars only, so the React `options: {value,label}[]`
// prop is written as one string: "ko:한국어, ja:일본어". A bare segment
// ("한국어, 일본어") uses the label as its value. Without this, a plan
// could name a select but never its choices, and plan --code always
// emitted options={[]} — a control the user cannot choose anything in.
// Shared by plan validation, template validation, and code generation so
// the three surfaces accept exactly the same format.

export interface PlanOption {
  value: string;
  label: string;
  /** Written as a "disabled:" segment prefix: "disabled:ja:일본어".
      Every items/options component except Breadcrumb supports a
      per-item disabled state; without this spelling generated screens
      silently made unavailable choices tappable again. */
  disabled?: boolean;
  /** Navigation items only (BottomNav, DropdownMenu), written as a
      third segment: "home:홈:/". Items without URLs cannot be
      middle-clicked, link-copied, or crawled; only components whose
      items are real navigation opt in, so labels elsewhere may keep
      their colons. */
  href?: string;
}

export const PLAN_OPTIONS_EXAMPLE = 'ko:한국어, ja:일본어';

export function parsePlanOptions(
  value: unknown,
  noun = 'options',
  example = PLAN_OPTIONS_EXAMPLE,
  opts?: { allowHref?: boolean },
): { options: PlanOption[]; error: null } | { options: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { options: null, error: `${noun} must be a non-empty string like "${example}"` };
  }
  const options: PlanOption[] = [];
  const seen = new Set<string>();
  for (const segment of value.split(',')) {
    const trimmed = segment.trim();
    if (!trimmed) {
      return { options: null, error: `${noun} has an empty entry in "${value}"; write "${example}"` };
    }
    const disabled = trimmed.startsWith('disabled:');
    const entry = disabled ? trimmed.slice('disabled:'.length).trim() : trimmed;
    const colon = entry.indexOf(':');
    const optionValue = (colon === -1 ? entry : entry.slice(0, colon)).trim();
    let label = (colon === -1 ? entry : entry.slice(colon + 1)).trim();
    let href: string | undefined;
    if (opts?.allowHref && colon !== -1) {
      // "home:홈:/search" — href is everything after the second colon,
      // so "https://…" keeps its own colon intact.
      const hrefColon = label.indexOf(':');
      if (hrefColon !== -1) {
        href = label.slice(hrefColon + 1).trim();
        label = label.slice(0, hrefColon).trim();
        if (!href || /\s/.test(href)) {
          return { options: null, error: `${noun} entry "${trimmed}" has an empty or spaced href; write "home:홈:/" or drop the last colon` };
        }
      }
    }
    if (!optionValue || !label) {
      return { options: null, error: `${noun} entry "${trimmed}" needs both sides of the colon, like "${example.split(',')[0].trim()}"` };
    }
    if (seen.has(optionValue)) {
      return { options: null, error: `${noun} repeats "${optionValue}"; each entry needs a distinct value` };
    }
    seen.add(optionValue);
    options.push({
      value: optionValue,
      label,
      ...(disabled ? { disabled: true } : {}),
      ...(href ? { href } : {}),
    });
  }
  return { options, error: null };
}

// Tabs label spelling: slash-separated children, "전체 / 진행 중 / 완료".
// A "disabled:" segment prefix ("disabled:완료") marks that tab disabled,
// the same marker items/options use; without it a plan could not say a
// tab is unavailable and the literal prefix rendered as the tab label.
export interface PlanTabLabel {
  label: string;
  disabled?: boolean;
}

export const PLAN_TABS_EXAMPLE = '전체 / 진행 중 / disabled:완료';

export function parsePlanTabLabels(
  value: unknown,
): { tabs: PlanTabLabel[]; error: null } | { tabs: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { tabs: null, error: `tabs children must be tab labels like "${PLAN_TABS_EXAMPLE}"` };
  }
  const tabs: PlanTabLabel[] = [];
  for (const segment of value.split('/')) {
    const trimmed = segment.trim();
    const disabled = trimmed.startsWith('disabled:');
    const label = disabled ? trimmed.slice('disabled:'.length).trim() : trimmed;
    if (!label) {
      return { tabs: null, error: `tabs has an empty tab label in "${value}"; write "${PLAN_TABS_EXAMPLE}"` };
    }
    tabs.push(disabled ? { label, disabled: true } : { label });
  }
  if (tabs.every((t) => t.disabled)) {
    return { tabs: null, error: 'every tab is disabled; at least one tab must stay selectable, remove a "disabled:" prefix' };
  }
  return { tabs, error: null };
}

// Chart data spelling: "1월:120, 2월:180" (label:number). A bare number
// or a non-numeric value used to be inexpressible, so generated charts
// always received data={[]}.
export interface PlanChartPoint {
  label: string;
  value: number;
}

export function parsePlanChartData(
  value: unknown,
): { points: PlanChartPoint[]; error: null } | { points: null; error: string } {
  const example = '1월:120, 2월:180';
  if (typeof value !== 'string' || !value.trim()) {
    return { points: null, error: `data must be a non-empty string like "${example}"` };
  }
  const points: PlanChartPoint[] = [];
  const seen = new Set<string>();
  for (const segment of value.split(',')) {
    const trimmed = segment.trim();
    const colon = trimmed.lastIndexOf(':');
    const label = colon === -1 ? '' : trimmed.slice(0, colon).trim();
    const raw = colon === -1 ? '' : trimmed.slice(colon + 1).trim();
    const num = raw === '' ? NaN : Number(raw);
    if (!label || !Number.isFinite(num)) {
      return {
        points: null,
        error: `data entry "${trimmed}" must be "label:number" like "${example.split(',')[0].trim()}"`,
      };
    }
    if (seen.has(label)) {
      return { points: null, error: `data repeats "${label}"; each entry needs a distinct label` };
    }
    seen.add(label);
    points.push({ label, value: num });
  }
  return { points, error: null };
}

// Tree data spelling: comma-separated paths, "src > components, src > lib,
// README". Shared prefixes merge into one parent; node ids are the path
// joined with "/" so a plan can name one in selectedId ("src/lib").
export interface PlanTreeNode {
  id: string;
  label: string;
  children?: PlanTreeNode[];
}

export function parsePlanTreeData(
  value: unknown,
): { nodes: PlanTreeNode[]; error: null } | { nodes: null; error: string } {
  const example = 'src > components, src > lib, README';
  if (typeof value !== 'string' || !value.trim()) {
    return { nodes: null, error: `data must be a non-empty string like "${example}"` };
  }
  const roots: PlanTreeNode[] = [];
  for (const segment of value.split(',')) {
    const parts = segment.split('>').map((p) => p.trim());
    if (parts.some((p) => !p)) {
      return {
        nodes: null,
        error: `data entry "${segment.trim()}" has an empty path segment; write "${example}"`,
      };
    }
    let level = roots;
    let prefix = '';
    for (const part of parts) {
      prefix = prefix ? `${prefix}/${part}` : part;
      let node = level.find((n) => n.id === prefix);
      if (!node) {
        node = { id: prefix, label: part };
        level.push(node);
      }
      node.children ??= [];
      level = node.children;
    }
  }
  const prune = (nodes: PlanTreeNode[]): PlanTreeNode[] =>
    nodes.map((n) => {
      const children = n.children && n.children.length > 0 ? prune(n.children) : undefined;
      return children ? { id: n.id, label: n.label, children } : { id: n.id, label: n.label };
    });
  return { nodes: prune(roots), error: null };
}

// Table spelling: columns "이름, 상태, 가입일", rows separated by
// semicolons with comma cells, "홍길동, 활성, 2026-01-01; 김영희, 대기,
// 2026-02-01". Table was the last structured component with no scalar
// spelling, so a plan table generated <Table>Table</Table> — bare text
// inside <table>. Either side may stand alone (columns with an
// emptyText row, or headerless rows), but a row whose cell count
// disagrees with the columns (or with the first row) would render a
// ragged table, so it is rejected here where validation and codegen
// share the parse. Empty cells are allowed ("홍길동,, 2026-01-01").
export interface PlanTableColumn {
  label: string;
  /** "sort:가입일" — a sortable header with no current direction. */
  sortable: boolean;
  /** "sort-asc:가입일" / "sort-desc:가입일" — the sorted column. */
  sortDirection: 'asc' | 'desc' | null;
}

export interface PlanTable {
  columns: PlanTableColumn[] | null;
  rows: string[][] | null;
}

export const PLAN_TABLE_COLUMNS_EXAMPLE = '이름, 상태, 가입일';
export const PLAN_TABLE_ROWS_EXAMPLE = '홍길동, 활성, 2026-01-01; 김영희, 대기, 2026-02-01';

export function parsePlanTable(
  columnsValue: unknown,
  rowsValue: unknown,
): { table: PlanTable; error: null } | { table: null; error: string; prop: 'columns' | 'rows' } {
  let columns: PlanTableColumn[] | null = null;
  if (columnsValue !== undefined) {
    if (typeof columnsValue !== 'string' || !columnsValue.trim()) {
      return {
        table: null, prop: 'columns',
        error: `columns must be a non-empty string like "${PLAN_TABLE_COLUMNS_EXAMPLE}"`,
      };
    }
    columns = columnsValue.split(',').map((entry) => {
      const text = entry.trim();
      const match = /^sort(?:-(asc|desc))?:\s*(.*)$/.exec(text);
      if (!match) return { label: text, sortable: false, sortDirection: null };
      return {
        label: match[2].trim(),
        sortable: true,
        sortDirection: (match[1] as 'asc' | 'desc' | undefined) ?? null,
      };
    });
    if (columns.some((c) => !c.label)) {
      return {
        table: null, prop: 'columns',
        error: `columns has an empty entry in "${columnsValue}"; write "${PLAN_TABLE_COLUMNS_EXAMPLE}" (prefix a sortable column with "sort:", the sorted one with "sort-asc:" or "sort-desc:")`,
      };
    }
    // aria-sort belongs to one column; two directions would contradict.
    if (columns.filter((c) => c.sortDirection).length > 1) {
      return {
        table: null, prop: 'columns',
        error: `columns marks more than one sorted column in "${columnsValue}"; keep one "sort-asc:"/"sort-desc:" and write the rest as "sort:"`,
      };
    }
  }
  let rows: string[][] | null = null;
  if (rowsValue !== undefined) {
    if (typeof rowsValue !== 'string' || !rowsValue.trim()) {
      return {
        table: null, prop: 'rows',
        error: `rows must be a non-empty string like "${PLAN_TABLE_ROWS_EXAMPLE}"`,
      };
    }
    rows = rowsValue.split(';').map((row) => row.split(',').map((cell) => cell.trim()));
    const expected = columns?.length ?? rows[0].length;
    for (let i = 0; i < rows.length; i += 1) {
      if (rows[i].every((cell) => !cell)) {
        return {
          table: null, prop: 'rows',
          error: `rows entry ${i + 1} is empty; separate rows with ";" like "${PLAN_TABLE_ROWS_EXAMPLE}"`,
        };
      }
      if (rows[i].length !== expected) {
        return {
          table: null, prop: 'rows',
          error: columns
            ? `rows entry ${i + 1} has ${rows[i].length} cells but columns has ${expected}; write "${PLAN_TABLE_ROWS_EXAMPLE}"`
            : `rows entry ${i + 1} has ${rows[i].length} cells but the first row has ${expected}; every row needs the same cell count`,
        };
      }
    }
  }
  return { table: { columns, rows }, error: null };
}

/** Calendar selected-day spelling: a real calendar date, "2026-12-25". */
export function isPlanDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
