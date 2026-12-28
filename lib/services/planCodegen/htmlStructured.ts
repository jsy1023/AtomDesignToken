// Structured-data HTML renderers (table, pagination, accordion, dropdown).
import {
  parsePlanChartData,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  type PlanTabLabel,
  type PlanTreeNode,
} from '../../../packages/figma-plugin/src/planOptions';
import { escapeJsxAttr, escapeJsxText, planDefaultLabel } from './shared';
import { nextGeneratedId, splitLabels, type HtmlNodeContext } from './htmlShared';

export function renderHtmlStructured(c: HtmlNodeContext): string[] | null {
  const { node, depth, ctx, indent, id, props, text, childNodes, attrs, str, label, helperText, error, fieldId, messageId, describedBy, controlAttrs, wrapField, options } = c;
  if (id === 'table') {
    // Same scalar spelling as React: columns/rows become real
    // thead/tbody structure; children text alone used to land as bare
    // text inside <table>. It names the table when there is no caption.
    const parsed = parsePlanTable(props.columns, props.rows);
    const table = parsed.table ?? { columns: null, rows: null };
    const caption = str('caption');
    const emptyText = str('emptyText');
    const classes = [...attrs];
    // attrs[0] is the class attribute; striped/hoverable are the real
    // Table props, carried by their shipped CSS classes here.
    if (props.striped === true) classes[0] = classes[0].replace(/"$/, ' atom-table-striped"');
    if (props.hoverable === true) classes[0] = classes[0].replace(/"$/, ' atom-table-hoverable"');
    const name = caption ?? str('regionLabel') ?? text;
    const busy = props.loading === true;
    const lines = [
      `${indent}<table ${classes.join(' ')}${name && !caption ? ` aria-label="${escapeJsxAttr(name)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
    ];
    if (caption) lines.push(`${indent}  <caption>${escapeJsxText(caption)}</caption>`);
    if (table.columns) {
      lines.push(
        `${indent}  <thead>`,
        `${indent}    <tr>`,
        ...table.columns.map((c) => {
          if (!c.sortable) return `${indent}      <th scope="col">${escapeJsxText(c.label)}</th>`;
          const ariaSort = c.sortDirection === 'asc' ? 'ascending' : c.sortDirection === 'desc' ? 'descending' : 'none';
          const glyph = c.sortDirection === 'asc' ? '▲' : c.sortDirection === 'desc' ? '▼' : '↕';
          return `${indent}      <th scope="col" aria-sort="${ariaSort}"><button type="button" class="atom-table-sort-btn"><span>${escapeJsxText(c.label)}</span><span aria-hidden="true" class="atom-table-sort-glyph">${glyph}</span></button></th>`;
        }),
        `${indent}    </tr>`,
        `${indent}  </thead>`,
      );
    }
    if (table.rows || emptyText || busy) {
      lines.push(`${indent}  <tbody>`);
      if (table.rows) {
        for (const row of table.rows) {
          lines.push(
            `${indent}    <tr>`,
            ...row.map((cell) => `${indent}      <td>${escapeJsxText(cell)}</td>`),
            `${indent}    </tr>`,
          );
        }
      } else if (busy) {
        lines.push(
          `${indent}    <tr>`,
          `${indent}      <td colspan="${table.columns?.length ?? 1}" role="status">${escapeJsxText(str('loadingText') ?? planDefaultLabel(str('locale'), 'loading'))}</td>`,
          `${indent}    </tr>`,
        );
      } else if (emptyText) {
        lines.push(
          `${indent}    <tr>`,
          `${indent}      <td colspan="${table.columns?.length ?? 1}">${escapeJsxText(emptyText)}</td>`,
          `${indent}    </tr>`,
        );
      }
      lines.push(`${indent}  </tbody>`);
    }
    lines.push(`${indent}</table>`);
    return lines;
  }
  if (id === 'pagination') {
    const total = typeof props.totalPages === 'number' && Number.isFinite(props.totalPages)
      ? Math.max(Math.floor(props.totalPages), 1) : 5;
    const current = typeof props.currentPage === 'number' && Number.isFinite(props.currentPage)
      ? Math.min(Math.max(Math.floor(props.currentPage), 1), total) : 1;
    const navLabel = str('aria-label') ?? ({ ko: '페이지 네비게이션', en: 'Pagination', ja: 'ページネーション' } as Record<string, string>)[str('locale') ?? 'ko'] ?? '페이지 네비게이션';
    const template = str('pageHrefTemplate');
    const labels = ({
      ko: { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` },
      en: { prev: 'Previous', prevPage: 'Previous page', next: 'Next', nextPage: 'Next page', page: (p: number) => `Page ${p}` },
      ja: { prev: '前へ', prevPage: '前のページ', next: '次へ', nextPage: '次のページ', page: (p: number) => `${p}ページ` },
    } as Record<string, { prev: string; prevPage: string; next: string; nextPage: string; page: (p: number) => string }>)[str('locale') ?? 'ko']
      ?? { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` };
    // Same window as React paginationItems: first, last, current ± 1,
    // ellipsis where pages are skipped — rendering every page made a
    // 1,000-page plan emit 1,000 controls.
    const windowed: Array<number | 'ellipsis'> = total <= 7
      ? Array.from({ length: total }, (_, i) => i + 1)
      : [1, current - 1, current, current + 1, total]
        .filter((p, i, all) => p >= 1 && p <= total && all.indexOf(p) === i)
        .sort((a, b) => a - b)
        .flatMap((p, i, pages) => (i > 0 && p - pages[i - 1] > 1 ? ['ellipsis' as const, p] : [p]));
    // With pageHrefTemplate the controls are links (prev/next at the
    // boundaries are href-less disabled anchors, like React); without
    // it React is button mode, so the static controls are buttons —
    // href="#" anchors navigated to the top of the page. Prev/next and
    // per-page aria-labels exist in both modes.
    const hrefFor = (page: number) => escapeJsxAttr((template ?? '').split('{page}').join(String(page)));
    const control = (page: number, content: string, ariaLabelText: string, disabled: boolean, active = false) => {
      const cls = active ? 'atom-pagination-btn atom-pagination-active' : 'atom-pagination-btn';
      const currentAttr = active ? ' aria-current="page"' : '';
      if (!template) {
        return `${indent}  <button type="button" class="${cls}"${currentAttr} aria-label="${escapeJsxAttr(ariaLabelText)}"${disabled ? ' disabled' : ''}>${content}</button>`;
      }
      return disabled
        ? `${indent}  <a class="${cls}" aria-label="${escapeJsxAttr(ariaLabelText)}" aria-disabled="true" tabindex="-1">${content}</a>`
        : `${indent}  <a class="${cls}" href="${hrefFor(page)}"${currentAttr} aria-label="${escapeJsxAttr(ariaLabelText)}">${content}</a>`;
    };
    return [
      `${indent}<nav ${attrs.join(' ')} aria-label="${escapeJsxAttr(navLabel)}">`,
      control(current - 1, `&lt; ${escapeJsxText(labels.prev)}`, labels.prevPage, current <= 1),
      ...windowed.map((item) => item === 'ellipsis'
        ? `${indent}  <span class="atom-pagination-ellipsis" aria-hidden="true">…</span>`
        : control(item, String(item), labels.page(item), false, item === current)),
      control(current + 1, `${escapeJsxText(labels.next)} &gt;`, labels.nextPage, current >= total),
      `${indent}</nav>`,
    ];
  }
  if (id === 'accordion') {
    const parsedItems = parsePlanOptions(props.items, 'items').options;
    const busy = props.loading === true;
    if (!parsedItems && (busy || str('emptyText'))) {
      return [
        `${indent}<div ${attrs.join(' ')}${busy ? ' aria-busy="true"' : ''}>`,
        `${indent}  <p role="status">${escapeJsxText(busy ? (str('loadingText') ?? planDefaultLabel(str('locale'), 'loading')) : str('emptyText')!)}</p>`,
        `${indent}</div>`,
      ];
    }
    const items = parsedItems
      ?? [{ value: text ?? planDefaultLabel(str('locale'), 'item'), label: text ?? planDefaultLabel(str('locale'), 'item') }];
    // React Accordion defaults to single mode: opening one item closes
    // the others, and only the first openId starts open. A shared
    // <details name> group is the native equivalent; without it every
    // static item could stay open at once. The group name is unique
    // per accordion instance so separate accordions never close each
    // other.
    const single = str('mode') !== 'multiple';
    const groupName = single
      ? (typeof props.id === 'string' ? props.id : nextGeneratedId(ctx, 'atom-accordion'))
      : null;
    const openIds = (str('openIds') ?? '').split(',').map((v) => v.trim());
    const firstOpen = items.findIndex((_, i) => openIds.includes(`item-${i + 1}`));
    return [
      `${indent}<div ${attrs.join(' ')}${busy ? ' aria-busy="true"' : ''}>`,
      ...items.flatMap((item, i) => [
        `${indent}  <details class="atom-accordion-item"${groupName ? ` name="${escapeJsxAttr(groupName)}"` : ''}${openIds.includes(`item-${i + 1}`) && (!single || i === firstOpen) ? ' open' : ''}>`,
        `${indent}    <summary class="atom-accordion-trigger"${item.disabled ? ' aria-disabled="true"' : ''}>${escapeJsxText(item.value)}</summary>`,
        ...(item.label !== item.value
          ? [`${indent}    <div class="atom-accordion-content">${escapeJsxText(item.label)}</div>`] : []),
        `${indent}  </details>`,
      ]),
      `${indent}</div>`,
    ];
  }
  if (id === 'dropdown-menu') {
    const items = parsePlanOptions(props.items, 'items', undefined, { allowHref: true }).options ?? [];
    const busy = props.loading === true;
    return [
      `${indent}<details ${attrs.join(' ')}>`,
      // Inner classes mirror React DropdownMenu (trigger/menu/item/
      // loading/empty); bare summary/ul/button rendered unstyled.
      `${indent}  <summary class="atom-dropdown-trigger">${escapeJsxText(str('trigger') ?? text ?? planDefaultLabel(str('locale'), 'menu'))}</summary>`,
      `${indent}  <ul class="atom-dropdown-menu" role="menu"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
      // Items still fetching: a loading row, not the empty message.
      ...(busy && items.length === 0
        ? [`${indent}    <li class="atom-dropdown-loading" role="status" aria-disabled="true">${escapeJsxText(str('loadingText') ?? planDefaultLabel(str('locale'), 'loading'))}</li>`] : []),
      // A link item is an anchor; a disabled one drops its href
      // (anchors have no disabled attribute) and carries aria-disabled.
      ...items.map((item) => item.href
        ? (item.disabled
          ? `${indent}    <li><a class="atom-dropdown-item" data-value="${escapeJsxAttr(item.value)}" aria-disabled="true">${escapeJsxText(item.label)}</a></li>`
          : `${indent}    <li><a class="atom-dropdown-item" href="${escapeJsxAttr(item.href)}" data-value="${escapeJsxAttr(item.value)}">${escapeJsxText(item.label)}</a></li>`)
        : `${indent}    <li><button type="button" class="atom-dropdown-item" data-value="${escapeJsxAttr(item.value)}"${item.disabled ? ' disabled' : ''}>${escapeJsxText(item.label)}</button></li>`),
      ...(!busy && items.length === 0 && str('emptyText')
        ? [`${indent}    <li class="atom-dropdown-empty" aria-disabled="true">${escapeJsxText(str('emptyText')!)}</li>`] : []),
      `${indent}  </ul>`,
      `${indent}</details>`,
    ];
  }
  return null;
}
