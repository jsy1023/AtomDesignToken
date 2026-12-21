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
import { escapeJsxAttr, escapeJsxText } from './shared';
import { splitLabels, type HtmlNodeContext } from './htmlShared';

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
          `${indent}      <td colspan="${table.columns?.length ?? 1}" role="status">${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</td>`,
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
    const total = typeof props.totalPages === 'number' ? props.totalPages : 5;
    const current = typeof props.currentPage === 'number' ? props.currentPage : 1;
    const navLabel = str('aria-label') ?? ({ ko: '페이지 네비게이션', en: 'Pagination', ja: 'ページネーション' } as Record<string, string>)[str('locale') ?? 'ko'] ?? '페이지 네비게이션';
    const template = str('pageHrefTemplate');
    if (!template) {
      return [
        `${indent}<nav ${attrs.join(' ')} aria-label="${escapeJsxAttr(navLabel)}">`,
        // Same button classes as the pageHrefTemplate branch below;
        // bare anchors rendered as plain inline links.
        ...Array.from({ length: total }, (_, i) =>
          `${indent}  <a class="atom-pagination-btn${i + 1 === current ? ' atom-pagination-active' : ''}" href="#"${i + 1 === current ? ' aria-current="page"' : ''}>${i + 1}</a>`),
        `${indent}</nav>`,
      ];
    }
    // Link pagination: substitute the page number into every {page},
    // and prev/next at the boundaries are href-less disabled anchors
    // (anchors have no disabled attribute), like the React component.
    const labels = ({
      ko: { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` },
      en: { prev: 'Previous', prevPage: 'Previous page', next: 'Next', nextPage: 'Next page', page: (p: number) => `Page ${p}` },
      ja: { prev: '前へ', prevPage: '前のページ', next: '次へ', nextPage: '次のページ', page: (p: number) => `${p}ページ` },
    } as Record<string, { prev: string; prevPage: string; next: string; nextPage: string; page: (p: number) => string }>)[str('locale') ?? 'ko']
      ?? { prev: '이전', prevPage: '이전 페이지', next: '다음', nextPage: '다음 페이지', page: (p: number) => `${p} 페이지` };
    const hrefFor = (page: number) => escapeJsxAttr(template.split('{page}').join(String(page)));
    const control = (page: number, content: string, ariaLabelText: string, disabled: boolean, active = false) => {
      const cls = active ? 'atom-pagination-btn atom-pagination-active' : 'atom-pagination-btn';
      return disabled
        ? `${indent}  <a class="${cls}" aria-label="${escapeJsxAttr(ariaLabelText)}" aria-disabled="true" tabindex="-1">${content}</a>`
        : `${indent}  <a class="${cls}" href="${hrefFor(page)}"${active ? ' aria-current="page"' : ''} aria-label="${escapeJsxAttr(ariaLabelText)}">${content}</a>`;
    };
    return [
      `${indent}<nav ${attrs.join(' ')} aria-label="${escapeJsxAttr(navLabel)}">`,
      control(current - 1, `&lt; ${escapeJsxText(labels.prev)}`, labels.prevPage, current <= 1),
      ...Array.from({ length: total }, (_, i) =>
        control(i + 1, String(i + 1), labels.page(i + 1), false, i + 1 === current)),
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
        `${indent}  <p role="status">${escapeJsxText(busy ? (str('loadingText') ?? '불러오는 중…') : str('emptyText')!)}</p>`,
        `${indent}</div>`,
      ];
    }
    const items = parsedItems
      ?? [{ value: text ?? '항목', label: text ?? '항목' }];
    return [
      `${indent}<div ${attrs.join(' ')}${busy ? ' aria-busy="true"' : ''}>`,
      ...items.flatMap((item, i) => [
        `${indent}  <details class="atom-accordion-item"${(str('openIds') ?? '').split(',').map((v) => v.trim()).includes(`item-${i + 1}`) ? ' open' : ''}>`,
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
      `${indent}  <summary class="atom-dropdown-trigger">${escapeJsxText(str('trigger') ?? text ?? '메뉴')}</summary>`,
      `${indent}  <ul class="atom-dropdown-menu" role="menu"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
      // Items still fetching: a loading row, not the empty message.
      ...(busy && items.length === 0
        ? [`${indent}    <li class="atom-dropdown-loading" role="status" aria-disabled="true">${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</li>`] : []),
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
