// Display/navigation HTML renderers (button..calendar).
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

export function renderHtmlDisplay(c: HtmlNodeContext): string[] | null {
  const { node, depth, ctx, indent, id, props, text, childNodes, attrs, str, label, helperText, error, fieldId, messageId, describedBy, controlAttrs, wrapField, options } = c;
  if (id === 'button') {
    const href = str('href');
    if (typeof href === 'string') {
      // Link CTA: an anchor with button classes. Disabled/loading drops
      // href (not navigable/focusable); _blank merges noopener noreferrer.
      const busy = props.loading === true;
      const off = props.disabled === true || busy;
      const target = str('target');
      const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
      if (target === '_blank') {
        for (const token of ['noopener', 'noreferrer']) {
          if (!relTokens.includes(token)) relTokens.push(token);
        }
      }
      const linkAttrs = off
        ? ' aria-disabled="true" tabindex="-1"'
        : ` href="${escapeJsxAttr(href)}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}${props.download === true ? ' download=""' : typeof props.download === 'string' ? ` download="${escapeJsxAttr(props.download)}"` : ''}`;
      const busyAttr = busy ? ' aria-busy="true"' : '';
      const iconAttr = props.isIconOnly === true ? ' data-icon-only="true"' : '';
      return [`${indent}<a ${attrs.join(' ')}${linkAttrs}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}</a>`];
    }
    const type = str('buttonType') ?? 'button';
    // Loading disables the React Button too (no double submit); static
    // markup keeps both the disabled state and aria-busy.
    const busy = props.loading === true;
    const disabled = props.disabled === true || busy ? ' disabled' : '';
    const busyAttr = busy ? ' aria-busy="true"' : '';
    const iconAttr = props.isIconOnly === true ? ' data-icon-only="true"' : '';
    const formAttr = str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : '';
    const nameAttr = str('name') ? ` name="${escapeJsxAttr(str('name')!)}"` : '';
    const valueAttr = str('value') ? ` value="${escapeJsxAttr(str('value')!)}"` : '';
    return [`${indent}<button ${attrs.join(' ')} type="${escapeJsxAttr(type)}"${formAttr}${nameAttr}${valueAttr}${disabled}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}</button>`];
  }
  if (id === 'separator') {
    const sepLabel = str('label');
    if (sepLabel) {
      return [`${indent}<div class="atom-separator-with-label" data-atom-component="separator"><span>${escapeJsxText(sepLabel)}</span></div>`];
    }
    if (str('orientation') === 'vertical') {
      return [`${indent}<div class="atom-separator atom-separator-vertical" data-atom-component="separator" role="separator" aria-orientation="vertical"></div>`];
    }
    return [`${indent}<hr ${attrs.join(' ')} />`];
  }
  if (id === 'skeleton') {
    const classes = [...attrs];
    if (props.circle === true || str('variant') === 'circle') {
      classes[0] = classes[0].replace(/"$/, ' atom-skeleton-circle"');
    }
    const size = [
      ...(typeof props.width === 'number' ? [`width: ${props.width}px`] : []),
      ...(typeof props.height === 'number' ? [`height: ${props.height}px`] : []),
    ];
    const styleAttr = size.length > 0 ? ` style="${size.join('; ')}"` : '';
    return [`${indent}<div ${classes.join(' ')} aria-hidden="true"${styleAttr}></div>`];
  }
  if (id === 'avatar') {
    const inner = str('src')
      ? `<img class="atom-avatar-img" src="${escapeJsxAttr(str('src')!)}" alt="${escapeJsxAttr(str('alt') ?? '')}" />`
      : `<span class="atom-avatar-fallback">${escapeJsxText(str('fallback') ?? text ?? '')}</span>`;
    const presence = str('presence')
      ? `<span class="atom-avatar-status" data-presence="${escapeJsxAttr(str('presence')!)}" role="img" aria-label="${escapeJsxAttr(str('presence')!)}"></span>`
      : '';
    const href = str('href');
    if (typeof href === 'string') {
      // Link avatar: an anchor with avatar classes. Disabled drops href
      // (not navigable/focusable); _blank merges noopener noreferrer.
      const off = props.disabled === true;
      const target = str('target');
      const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
      if (target === '_blank') {
        for (const token of ['noopener', 'noreferrer']) {
          if (!relTokens.includes(token)) relTokens.push(token);
        }
      }
      const linkAttrs = off
        ? ' aria-disabled="true" tabindex="-1"'
        : ` href="${escapeJsxAttr(href)}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}${props.download === true ? ' download=""' : typeof props.download === 'string' ? ` download="${escapeJsxAttr(props.download)}"` : ''}`;
      return [`${indent}<a ${attrs.join(' ')}${linkAttrs}>${inner}${presence}</a>`];
    }
    return [`${indent}<span ${attrs.join(' ')}>${inner}${presence}</span>`];
  }
  if (id === 'progress') {
    const value = typeof props.value === 'number' ? props.value : 0;
    const max = typeof props.max === 'number' && props.max > 0 ? props.max : 100;
    const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)));
    const showPct = props.showValue === true && props.indeterminate !== true;
    const aria = props.indeterminate === true
      ? 'aria-valuemin="0" aria-valuemax="100"'
      : `aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}"${showPct ? ` aria-valuetext="${pct}%"` : ''}`;
    const name = str('aria-label') ?? text;
    const track = [
      `${indent}<div ${attrs.join(' ')} role="progressbar" ${aria}${name ? ` aria-label="${escapeJsxAttr(name)}"` : ''}>`,
      `${indent}  <span class="atom-progress-bar${props.indeterminate === true ? ' atom-progress-indeterminate' : ''}"${props.indeterminate === true ? '' : ` style="width: ${pct}%"`}></span>`,
      `${indent}</div>`,
    ];
    if (!showPct) return track;
    return [
      `${indent}<div class="atom-progress-with-value" data-atom-component="progress">`,
      ...track.map((line) => `  ${line}`),
      `${indent}  <span class="atom-progress-value" aria-hidden="true">${pct}%</span>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'tabs' && childNodes.length === 0) {
    const tabs: PlanTabLabel[] = parsePlanTabLabels(text).tabs
      ?? splitLabels(text).map((label) => ({ label }));
    const firstEnabled = tabs.findIndex((t) => !t.disabled);
    const named = str('defaultValue')
      ? tabs.findIndex((t) => t.label === str('defaultValue') && !t.disabled)
      : -1;
    const openIndex = named >= 0 ? named : firstEnabled;
    return [
      `${indent}<div ${attrs.join(' ')}>`,
      `${indent}  <div role="tablist">`,
      ...tabs.map((tab, i) => tab.href
        ? `${indent}    <a role="tab" aria-selected="${i === openIndex}"${tab.disabled ? ' aria-disabled="true" tabindex="-1"' : ` href="${escapeJsxAttr(tab.href)}"`}>${escapeJsxText(tab.label)}</a>`
        : `${indent}    <button type="button" role="tab" aria-selected="${i === openIndex}"${tab.disabled ? ' disabled' : ''}>${escapeJsxText(tab.label)}</button>`),
      `${indent}  </div>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'breadcrumb' || id === 'stepper' || id === 'bottom-nav') {
    const labels = splitLabels(text);
    const current = id === 'stepper' && typeof props.current === 'number' ? props.current : -1;
    const item = (l: string, i: number) => {
      const cur = i === current ? ' aria-current="step"' : '';
      return id === 'stepper'
        ? `${indent}  <li${cur}>${escapeJsxText(l)}</li>`
        : `${indent}  <li><a href="#"${cur}>${escapeJsxText(l)}</a></li>`;
    };
    const tag = id === 'stepper' ? 'ol' : 'nav';
    // Landmark names follow the plan locale like the React components
    // (components/ui/labels.ts); a bare <nav> is indistinguishable from
    // every other nav landmark on the page.
    const LANDMARK_LABELS: Record<string, Record<string, string>> = {
      breadcrumb: { ko: '탐색 경로', en: 'Breadcrumb', ja: 'パンくずリスト' },
      'bottom-nav': { ko: '하단 탐색', en: 'Bottom navigation', ja: '下部ナビゲーション' },
      stepper: { ko: '진행 단계', en: 'Progress steps', ja: '進行ステップ' },
    };
    const landmarkLabel = str('aria-label') ?? LANDMARK_LABELS[id][str('locale') ?? 'ko'] ?? LANDMARK_LABELS[id].ko;
    // Structured items carry real hrefs (breadcrumb, stepper) and the
    // active id (bottom-nav); slash children remain the label-only
    // fallback.
    const structured = parsePlanOptions(props.items, 'items', undefined, { allowHref: id !== 'breadcrumb', allowBadge: id === 'bottom-nav' }).options;
    const structuredLines = structured?.map((o, i) => {
      if (id === 'breadcrumb') {
        const isLast = i === structured.length - 1;
        return o.label === o.value || isLast
          ? `${indent}    <li${isLast ? ' aria-current="page"' : ''}>${escapeJsxText(o.value)}</li>`
          : `${indent}    <li><a href="${escapeJsxAttr(o.label)}">${escapeJsxText(o.value)}</a></li>`;
      }
      const cur = str('active') === o.value ? ' aria-current="page"' : '';
      // The badge count joins the accessible name (locale wording like
      // components/ui/labels.ts badgeCount); the pill itself is hidden
      // from assistive tech so the number is not read twice.
      const badgePill = o.badge
        ? ` <span class="atom-bottom-nav-badge" aria-hidden="true">${escapeJsxText(o.badge)}</span>`
        : '';
      const badgeName = o.badge
        ? ` aria-label="${escapeJsxAttr(`${o.label}, ${/^\d+$/.test(o.badge)
          ? ({ ko: `새 알림 ${o.badge}개`, en: `${o.badge} new notifications`, ja: `新着${o.badge}件` } as Record<string, string>)[str('locale') ?? 'ko'] ?? `새 알림 ${o.badge}개`
          : o.badge}`)}"`
        : '';
      // A disabled tab is not a link: no href to follow, aria-disabled
      // carries the state (anchors have no disabled attribute).
      return o.disabled
        ? `${indent}    <li><span data-value="${escapeJsxAttr(o.value)}" aria-disabled="true"${badgeName}>${escapeJsxText(o.label)}${badgePill}</span></li>`
        : `${indent}    <li><a href="${escapeJsxAttr(o.href ?? '#')}" data-value="${escapeJsxAttr(o.value)}"${cur}${badgeName}>${escapeJsxText(o.label)}${badgePill}</a></li>`;
    });
    const stepperLines = structured?.map((o, i) => {
      const cur = i === current ? ' aria-current="step"' : '';
      // A disabled step is not a link: no href to follow, aria-disabled
      // carries the state (anchors have no disabled attribute).
      if (o.disabled) return `${indent}  <li${cur}><span aria-disabled="true">${escapeJsxText(o.label)}</span></li>`;
      return o.href
        ? `${indent}  <li${cur}><a href="${escapeJsxAttr(o.href)}">${escapeJsxText(o.label)}</a></li>`
        : `${indent}  <li${cur}>${escapeJsxText(o.label)}</li>`;
    });
    const inner = id === 'stepper'
      ? (stepperLines ?? labels.map(item))
      : [`${indent}  <ul>`, ...(structuredLines ?? labels.map((l, i) => `  ${item(l, i)}`)), `${indent}  </ul>`];
    return [`${indent}<${tag} ${attrs.join(' ')} aria-label="${escapeJsxAttr(landmarkLabel)}">`, ...inner, `${indent}</${tag}>`];
  }
  if (id === 'chart') {
    const points = parsePlanChartData(props.data).points ?? [];
    const busy = props.loading === true;
    const stateText = busy
      ? (str('loadingText') ?? '차트 불러오는 중…')
      : points.length === 0 ? str('emptyText') : null;
    return [
      `${indent}<figure ${attrs.join(' ')}${str('chartType') ? ` data-chart-type="${escapeJsxAttr(str('chartType')!)}"` : ''}${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
      ...(stateText ? [`${indent}  <p>${escapeJsxText(stateText)}</p>`] : []),
      `${indent}  <ul>`,
      ...points.map((p) => `${indent}    <li><span>${escapeJsxText(p.label)}</span> <data value="${p.value}">${p.value}</data></li>`),
      `${indent}  </ul>`,
      `${indent}</figure>`,
    ];
  }
  if (id === 'tree') {
    const nodes = parsePlanTreeData(props.data).nodes ?? [];
    const renderTree = (list: PlanTreeNode[], depth: number): string[] =>
      list.flatMap((n) => {
        const pad = '  '.repeat(depth);
        const cur = str('selectedId') === n.id ? ' aria-selected="true"' : '';
        const dis = n.disabled ? ' aria-disabled="true"' : '';
        // Linked nodes are real anchors; a disabled link drops its href.
        const label = n.href && !n.disabled
          ? `<a href="${escapeJsxAttr(n.href)}">${escapeJsxText(n.label)}</a>`
          : n.href
            ? `<span aria-disabled="true">${escapeJsxText(n.label)}</span>`
            : escapeJsxText(n.label);
        if (!n.children) return [`${pad}<li role="treeitem"${cur}${dis}>${label}</li>`];
        const expanded = (str('defaultExpandedIds') ?? '').split(',').includes(n.id);
        return [
          `${pad}<li role="treeitem"${cur}${dis} aria-expanded="${expanded}">${label}`,
          `${pad}  <ul role="group">`,
          ...renderTree(n.children, depth + 2),
          `${pad}  </ul>`,
          `${pad}</li>`,
        ];
      });
    const busy = props.loading === true;
    return [
      `${indent}<ul ${attrs.join(' ')} role="tree"${busy ? ' aria-busy="true"' : ''}>`,
      ...(nodes.length === 0 && busy
        ? [`${indent}  <li role="status">${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</li>`]
        : nodes.length === 0 && str('emptyText')
          ? [`${indent}  <li role="status">${escapeJsxText(str('emptyText')!)}</li>`]
          : renderTree(nodes, depth + 1)),
      `${indent}</ul>`,
    ];
  }
  if (id === 'command-palette') {
    const items = parsePlanOptions(props.items, 'items', undefined, { allowHref: true }).options ?? [];
    const busy = props.loading === true;
    return [
      `${indent}<div ${attrs.join(' ')} role="dialog" aria-label="${escapeJsxAttr(str('placeholder') ?? '명령 검색')}">`,
      `${indent}  <ul role="listbox"${busy ? ' aria-busy="true"' : ''}>`,
      ...(busy
        ? [`${indent}    <li role="status">${escapeJsxText(str('loadingText') ?? '명령 불러오는 중…')}</li>`]
        : items.map((o) => o.href
          ? (o.disabled
            ? `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}" aria-disabled="true"><a aria-disabled="true">${escapeJsxText(o.label)}</a></li>`
            : `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}"><a href="${escapeJsxAttr(o.href)}">${escapeJsxText(o.label)}</a></li>`)
          : `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}"${o.disabled ? ' aria-disabled="true"' : ''}>${escapeJsxText(o.label)}</li>`)),
      ...(!busy && items.length === 0 && str('emptyText')
        ? [`${indent}    <li>${escapeJsxText(str('emptyText')!)}</li>`] : []),
      `${indent}  </ul>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'calendar') {
    const selected = str('selected');
    const range = [
      ...(str('min') ? [`data-min="${escapeJsxAttr(str('min')!)}"`] : []),
      ...(str('max') ? [`data-max="${escapeJsxAttr(str('max')!)}"`] : []),
      ...(str('disabledDates')
        ? [`data-disabled-dates="${escapeJsxAttr(str('disabledDates')!)}"`]
        : []),
    ];
    const calError = str('error');
    const calHelp = str('helperText');
    return [
      `${indent}<div ${[...attrs, ...range].join(' ')} role="group"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${props.required === true ? ' aria-required="true"' : ''}${calError ? ' aria-invalid="true"' : ''}>`,
      ...(str('name')
        ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(selected ?? '')}" />`]
        : []),
      ...(selected
        ? [`${indent}  <time datetime="${escapeJsxAttr(selected)}" aria-current="date">${escapeJsxText(selected)}</time>`]
        : []),
      ...(calError
        ? [`${indent}  <span class="atom-field-error">${escapeJsxText(calError)}</span>`]
        : calHelp
          ? [`${indent}  <span class="atom-field-help">${escapeJsxText(calHelp)}</span>`]
          : []),
      `${indent}</div>`,
    ];
  }
  return null;
}
