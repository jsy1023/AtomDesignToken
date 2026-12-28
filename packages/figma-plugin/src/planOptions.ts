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
  /** Navigation items only (BottomNav, DropdownMenu, Stepper, CommandPalette), written as a
      third segment: "home:홈:/". Items without URLs cannot be
      middle-clicked, link-copied, or crawled; only components whose
      items are real navigation opt in, so labels elsewhere may keep
      their colons. */
  href?: string;
  /** BottomNav only, written as a bracket after the label:
      "alerts:알림[3]:/alerts". The unread count is the one piece of
      tab-bar state a plan could not express, so generated mobile
      screens always showed a badgeless bar. */
  badge?: string;
}

export const PLAN_OPTIONS_EXAMPLE = 'ko:한국어, ja:일본어';

// Generated HTML/Vue preserves href verbatim, so executable schemes
// (javascript:, data:, vbscript:) must never reach an anchor. Every plan
// href spelling shares this allowlist: http(s), mailto, tel, or a
// relative reference. Browsers strip tab/LF/CR anywhere in a URL and
// leading C0 controls/space before parsing the scheme, so the check
// normalizes the same way ("java\tscript:" is still javascript:).
export function disallowedPlanHrefScheme(href: string): string | null {
  const compact = href.replace(/[\t\n\r]/g, '').replace(/^[\u0000-\u0020]+/, '');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(compact)?.[1]?.toLowerCase();
  if (!scheme || ['http', 'https', 'mailto', 'tel'].includes(scheme)) return null;
  return scheme;
}

export function planHrefSchemeError(href: string, subject: string): string | null {
  const scheme = disallowedPlanHrefScheme(href);
  return scheme
    ? `${subject} uses a disallowed URL scheme "${scheme}:"; use http(s), mailto, tel, or a relative path`
    : null;
}


export function parsePlanOptions(
  value: unknown,
  noun = 'options',
  example = PLAN_OPTIONS_EXAMPLE,
  opts?: { allowHref?: boolean; allowBadge?: boolean },
): { options: PlanOption[]; error: null } | { options: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { options: null, error: `${noun} must be a non-empty string like "${example}"` };
  }
  const options: PlanOption[] = [];
  const seen = new Set<string>();
  for (const segment of splitPlanEscaped(value, ',')) {
    const trimmed = segment.trim();
    if (!trimmed) {
      return { options: null, error: `${noun} has an empty entry in "${value}"; write "${example}"` };
    }
    const disabled = trimmed.startsWith('disabled:');
    const entry = disabled ? trimmed.slice('disabled:'.length).trim() : trimmed;
    // A bare clock time ("10:00") is one choice, not value "10" with
    // label "00": booking/reservation plans list times this way, and
    // splitting at the colon silently changed the chosen time in the
    // generated screen while validation passed. A labelled time keeps
    // the whole clock as its value too ("13:00:오후 1시",
    // "disabled:16:00:마감") — splitting at the first colon made the
    // value "13" and the label "00:오후 1시", so a defaultValue of
    // "13:00" was rejected and, without one, the booked time silently
    // changed. A full HH:MM:SS stays a bare time (seconds), not a
    // labelled HH:MM.
    const isClockTime = /^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(entry);
    const labelledClock = isClockTime
      ? null
      : /^((?:[01]?\d|2[0-3]):[0-5]\d):(.+)$/.exec(entry);
    const colon = isClockTime ? -1 : entry.indexOf(':');
    const optionValue = labelledClock
      ? labelledClock[1]
      : (colon === -1 ? entry : entry.slice(0, colon)).trim();
    let label = labelledClock
      ? labelledClock[2].trim()
      : (colon === -1 ? entry : entry.slice(colon + 1)).trim();
    let href: string | undefined;
    if (opts?.allowHref && colon !== -1) {
      // "home:홈:/search" — href is everything after the second colon,
      // so "https://…" keeps its own colon intact.
      const hrefColon = label.indexOf(':');
      if (hrefColon !== -1) {
        const candidate = label.slice(hrefColon + 1).trim();
        // Only a URL-like third segment is an href; a label colon
        // ("edit:수정: 고급") stays in the label instead of becoming a
        // dead relative link named "고급".
        if (!candidate) {
          return { options: null, error: `${noun} entry "${trimmed}" has an empty href; write "home:홈:/" or drop the last colon` };
        }
        if (/^(\/|#|\?|\.|https?:|mailto:|tel:)/.test(candidate)) {
          href = candidate;
          label = label.slice(0, hrefColon).trim();
          if (/\s/.test(href)) {
            return { options: null, error: `${noun} entry "${trimmed}" has a spaced href; write "home:홈:/" or drop the last colon` };
          }
        }
      }
    }
    let badge: string | undefined;
    if (opts?.allowBadge) {
      // "alerts:알림[3]" / "alerts:알림[3]:/alerts" — the bracket sits
      // at the end of the label, after href extraction above.
      const bracket = label.match(/^(.*?)\[([^\]]*)\]$/);
      if (bracket) {
        badge = bracket[2].trim();
        if (!badge) {
          return { options: null, error: `${noun} entry "${trimmed}" has an empty badge; write "alerts:알림[3]" or drop the brackets` };
        }
        if (/\s/.test(badge)) {
          return { options: null, error: `${noun} entry "${trimmed}" has a spaced badge; write "alerts:알림[3]"` };
        }
        label = bracket[1].trim();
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
      ...(badge ? { badge } : {}),
    });
  }
  return { options, error: null };
}

// Tabs label spelling: slash-separated children, "전체 / 진행 중 / 완료".
// A "disabled:" segment prefix ("disabled:완료") marks that tab disabled,
// the same marker items/options use; without it a plan could not say a
// tab is unavailable and the literal prefix rendered as the tab label.
// A trailing bracket ("프로필[/settings/profile]") carries the tab href
// so settings/account tabs are real links; brackets keep href slashes
// from colliding with the label separator.
export interface PlanTabLabel {
  label: string;
  href?: string;
  disabled?: boolean;
}

export const PLAN_TABS_EXAMPLE = '전체 / 진행 중 / disabled:완료';

// Slash-separated children spelling (tabs, breadcrumb, stepper,
// bottom-nav): "전체 / 진행 중". A label that itself contains a slash
// ("입실/퇴실") escapes it as "\/" — without an escape the label
// silently split into two entries while validation passed, the same
// hole "\," closes for the comma spellings. "\\" is a literal
// backslash; other backslashes stay.
export function splitPlanSlashLabels(value: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === '\\' && (value[i + 1] === '/' || value[i + 1] === '\\')) {
      current += value[i + 1];
      i += 1;
    } else if (ch === '/') {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

export function parsePlanTabLabels(
  value: unknown,
): { tabs: PlanTabLabel[]; error: null } | { tabs: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { tabs: null, error: `tabs children must be tab labels like "${PLAN_TABS_EXAMPLE}"` };
  }
  // Split on '/' outside brackets so hrefs keep their own slashes;
  // "\/" keeps a slash inside the label itself ("입실\/퇴실").
  const segments: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === '\\' && (value[i + 1] === '/' || value[i + 1] === '\\')) {
      current += value[i + 1];
      i += 1;
      continue;
    }
    if (ch === '[') depth += 1;
    if (ch === ']') depth = Math.max(0, depth - 1);
    if (ch === '/' && depth === 0) {
      segments.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  segments.push(current);
  const tabs: PlanTabLabel[] = [];
  const seen = new Set<string>();
  for (const segment of segments) {
    const trimmed = segment.trim();
    const disabled = trimmed.startsWith('disabled:');
    const rest = disabled ? trimmed.slice('disabled:'.length).trim() : trimmed;
    const bracket = rest.match(/^(.*?)\[([^\]]*)\]$/);
    const label = (bracket ? bracket[1] : rest).trim();
    const href = bracket ? bracket[2].trim() : undefined;
    if (bracket && !href) {
      return { tabs: null, error: `tabs tab "${label}" has an empty href in "${value}"; write "프로필[/settings/profile]" or drop the brackets` };
    }
    if (href) {
      const schemeError = planHrefSchemeError(href, `tabs tab "${label}" href`);
      if (schemeError) return { tabs: null, error: schemeError };
    }
    if (!label) {
      return { tabs: null, error: `tabs has an empty tab label in "${value}"; write "${PLAN_TABS_EXAMPLE}"` };
    }
    // The label is the tab's identity (defaultValue names a tab by
    // label, Figma selection is active=<label>), so a repeat — even a
    // disabled twin — makes the target ambiguous and ships two
    // indistinguishable tabs, like the repeats items/options reject.
    if (seen.has(label)) {
      return { tabs: null, error: `tabs repeats "${label}"; each tab needs a distinct label` };
    }
    seen.add(label);
    tabs.push({ label, ...(href ? { href } : {}), ...(disabled ? { disabled: true } : {}) });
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
  for (const segment of splitPlanEscaped(value, ',')) {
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
// README". Shared prefixes merge into one parent; node ids are the label
// path joined with "/" so a plan can name one in selectedId ("src/lib").
// A segment may carry a link as "label:/href" (the items href spelling)
// and the usual "disabled:" prefix: "src:/src > lib:/src/lib,
// disabled:secret:/secret". The colon only starts an href when what
// follows looks like one ("/…", "#…", "?…", "./…", "../…", "scheme://…",
// "mailto:…", "tel:…"), so labels that already contain a colon
// ("회의 12:30") keep their old meaning; a trailing colon or a spaced
// href is rejected instead of silently rendering as a dead label.
export interface PlanTreeNode {
  id: string;
  label: string;
  href?: string;
  disabled?: boolean;
  children?: PlanTreeNode[];
}

const PLAN_TREE_HREF_LIKE = /^(\/|#|\?|\.\.?\/|[a-z][a-z0-9+.-]*:\/\/|mailto:|tel:)/i;

export function parsePlanTreeData(
  value: unknown,
): { nodes: PlanTreeNode[]; error: null } | { nodes: null; error: string } {
  const example = 'src:/src > lib:/src/lib, README';
  if (typeof value !== 'string' || !value.trim()) {
    return { nodes: null, error: `data must be a non-empty string like "${example}"` };
  }
  const roots: PlanTreeNode[] = [];
  for (const segment of splitPlanEscaped(value, ',')) {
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
      const disabled = part.startsWith('disabled:');
      const entry = disabled ? part.slice('disabled:'.length).trim() : part;
      let label = entry;
      let href: string | undefined;
      const colon = entry.indexOf(':');
      if (colon !== -1) {
        const rest = entry.slice(colon + 1);
        if (!rest.trim()) {
          return {
            nodes: null,
            error: `data entry "${part}" has an empty href; write "label:/href" or drop the colon`,
          };
        }
        if (PLAN_TREE_HREF_LIKE.test(rest.trim())) {
          const schemeError = planHrefSchemeError(rest.trim(), `data entry "${part}" href`);
          if (schemeError) return { nodes: null, error: schemeError };
          href = rest.trim();
          label = entry.slice(0, colon).trim();
          if (!label || /\s/.test(href)) {
            return {
              nodes: null,
              error: `data entry "${part}" has an empty label or spaced href; write "label:/href"`,
            };
          }
        }
      }
      if (!label) {
        return {
          nodes: null,
          error: `data entry "${segment.trim()}" has an empty path segment; write "${example}"`,
        };
      }
      prefix = prefix ? `${prefix}/${label}` : label;
      let node = level.find((n) => n.id === prefix);
      if (!node) {
        node = { id: prefix, label };
        level.push(node);
      }
      if (href) {
        if (node.href && node.href !== href) {
          return {
            nodes: null,
            error: `data node "${prefix}" is given two hrefs ("${node.href}" and "${href}"); keep one`,
          };
        }
        node.href = href;
      }
      if (disabled) node.disabled = true;
      node.children ??= [];
      level = node.children;
    }
  }
  const prune = (nodes: PlanTreeNode[]): PlanTreeNode[] =>
    nodes.map((n) => {
      const children = n.children && n.children.length > 0 ? prune(n.children) : undefined;
      return {
        id: n.id,
        label: n.label,
        ...(n.href ? { href: n.href } : {}),
        ...(n.disabled ? { disabled: true } : {}),
        ...(children ? { children } : {}),
      };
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

// Split on a delimiter that is not backslash-escaped, unescaping
// "\,", "\;" and "\\" in the pieces. A payment-summary cell such as
// "₩120,000" otherwise splits at the thousand comma and the row is
// rejected as ragged, so prices could not be written in a plan table
// at all (mobile-booking prototype proof); the same escape carries a
// priced room option ("standard:스탠다드 ₩120\,000") or a sentence
// comma in an item label through every comma-separated plan spelling
// (options/items, chart data, tree paths, footer columns). Other
// backslashes stay.
function splitPlanEscaped(value: string, delimiter: string, unescape = true): string[] {
  // Keep escape sequences raw while splitting so an escaped comma
  // survives the semicolon pass (and vice versa); unescape per piece.
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === '\\' && i + 1 < value.length && ',;\\'.includes(value[i + 1])) {
      current += ch + value[i + 1];
      i += 1;
    } else if (ch === delimiter) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return unescape ? parts.map((part) => part.replace(/\\([,;\\])/g, '$1')) : parts;
}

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
    columns = splitPlanEscaped(columnsValue, ',').map((entry) => {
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
    rows = splitPlanEscaped(rowsValue, ';', false).map((row) =>
      splitPlanEscaped(row, ',').map((cell) => cell.trim()),
    );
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
            ? `rows entry ${i + 1} has ${rows[i].length} cells but columns has ${expected}; write "${PLAN_TABLE_ROWS_EXAMPLE}" (escape a comma/semicolon inside a cell as "\\," / "\\;", e.g. "₩120\\,000")`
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

// Footer link-column spelling: groups separated by ";", each group is
// "제목:라벨=href,라벨=href" — "제품:기능=/features,가격=/pricing;
// 회사:소개=/about". Plan props are scalars only, so the React
// `columns: {title,links[]}[]` prop is written as one string; without
// it a plan footer could never carry its link columns. Shared by plan
// validation and code generation so both accept exactly one format.
export interface PlanFooterLink {
  label: string;
  href: string;
}

export interface PlanFooterColumn {
  title: string;
  links: PlanFooterLink[];
}

export const PLAN_FOOTER_COLUMNS_EXAMPLE = '제품:기능=/features,가격=/pricing; 회사:소개=/about,채용=/careers';

export function parsePlanFooterColumns(
  value: unknown,
): { columns: PlanFooterColumn[]; error: null } | { columns: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { columns: null, error: `columns must be a non-empty string like "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` };
  }
  const columns: PlanFooterColumn[] = [];
  for (const group of splitPlanEscaped(value, ';', false)) {
    const trimmed = group.trim();
    if (!trimmed) {
      return { columns: null, error: `columns has an empty group in "${value}"; separate groups with ";" like "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` };
    }
    const colon = trimmed.indexOf(':');
    const title = (colon === -1 ? '' : trimmed.slice(0, colon)).trim().replace(/\\([,;\\])/g, '$1');
    const rest = colon === -1 ? '' : trimmed.slice(colon + 1).trim();
    if (!title || !rest) {
      return { columns: null, error: `columns group "${trimmed}" needs a title and links, like "제품:기능=/features"` };
    }
    const links: PlanFooterLink[] = [];
    for (const entry of splitPlanEscaped(rest, ',')) {
      const link = entry.trim();
      const eq = link.indexOf('=');
      const label = (eq === -1 ? '' : link.slice(0, eq)).trim();
      const href = (eq === -1 ? '' : link.slice(eq + 1)).trim();
      if (!label || !href || /\s/.test(href)) {
        return { columns: null, error: `columns link "${link}" needs both sides of "=", like "기능=/features"` };
      }
      const schemeError = planHrefSchemeError(href, `columns link "${link}"`);
      if (schemeError) return { columns: null, error: schemeError };
      links.push({ label, href });
    }
    columns.push({ title, links });
  }
  return { columns, error: null };
}
