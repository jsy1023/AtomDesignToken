// Display/navigation HTML renderers (button..calendar).
import {
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  type PlanTabLabel,
  type PlanTreeNode,
} from '../../../packages/figma-plugin/src/planOptions';
import { escapeJsxAttr, escapeJsxText, planDefaultLabel } from './shared';
import { newTabHint, nextGeneratedId, splitLabels, type HtmlNodeContext } from './htmlShared';

export function renderHtmlDisplay(c: HtmlNodeContext): string[] | null {
  const { node, depth, ctx, indent, id, props, text, childNodes, attrs, str, label, helperText, error, fieldId, messageId, describedBy, controlAttrs, wrapField, options, renderChildrenAt } = c;
  if (id === 'button') {
    // Disclosure/toggle/nav trigger semantics survive into static markup
    // on both the <button> and link-CTA branches.
    const disclosureAttr = [
      typeof props['aria-expanded'] === 'boolean' ? ` aria-expanded="${props['aria-expanded']}"` : '',
      str('aria-controls') ? ` aria-controls="${escapeJsxAttr(str('aria-controls')!)}"` : '',
      str('aria-haspopup') ? ` aria-haspopup="${escapeJsxAttr(str('aria-haspopup')!)}"` : '',
      typeof props['aria-pressed'] === 'boolean' ? ` aria-pressed="${props['aria-pressed']}"` : '',
      typeof props['aria-current'] === 'boolean' || str('aria-current')
        ? ` aria-current="${escapeJsxAttr(String(props['aria-current']))}"` : '',
    ].join('');
    const href = str('href');
    if (typeof href === 'string') {
      // Link CTA: an anchor with button classes. Disabled/loading drops
      // href (not navigable/focusable); _blank merges noopener noreferrer.
      // React Button: status disabled/loading is functionally off too,
      // not just the atom-status--* paint class.
      const busy = props.loading === true || props.status === 'loading';
      const off = props.disabled === true || props.status === 'disabled' || busy;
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
      const nameAttr = str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : '';
      const hint = !off && target === '_blank' ? newTabHint(str('locale')) : '';
      return [`${indent}<a ${attrs.join(' ')}${linkAttrs}${nameAttr}${disclosureAttr}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}${hint}</a>`];
    }
    const type = str('buttonType') ?? 'button';
    // Loading disables the React Button too (no double submit); static
    // markup keeps both the disabled state and aria-busy.
    const busy = props.loading === true || props.status === 'loading';
    const disabled = props.disabled === true || props.status === 'disabled' || busy ? ' disabled' : '';
    const busyAttr = busy ? ' aria-busy="true"' : '';
    const iconAttr = props.isIconOnly === true ? ' data-icon-only="true"' : '';
    const formAttr = str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : '';
    const nameAttr = str('name') ? ` name="${escapeJsxAttr(str('name')!)}"` : '';
    const valueAttr = str('value') ? ` value="${escapeJsxAttr(str('value')!)}"` : '';
    const ariaNameAttr = str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : '';
    return [`${indent}<button ${attrs.join(' ')} type="${escapeJsxAttr(type)}"${formAttr}${nameAttr}${valueAttr}${ariaNameAttr}${disclosureAttr}${disabled}${busyAttr}${iconAttr}>${escapeJsxText(text ?? '')}</button>`];
  }
  if (id === 'heading' || id === 'text' || id === 'eyebrow') {
    // Semantic tag + the same atom classes the React components emit:
    // heading level from `as`, visual size from `size` (display/heading
    // classes), measure/tone/align as their token classes. The generic
    // htmlClasses size/variant suffixes (atom-heading--display-lg) have
    // no shipped CSS, so the class attribute is rebuilt here.
    const tone = str('tone') ? ` atom-tone-${str('tone')}` : '';
    const measure = str('measure') && str('measure') !== 'none' ? ` atom-measure-${str('measure')}` : '';
    const align = str('align') && str('align') !== 'start' ? ` atom-text-align-${str('align')}` : '';
    let tag: string;
    let classes: string;
    if (id === 'heading') {
      tag = ['h1', 'h2', 'h3', 'h4'].includes(str('as') ?? '') ? str('as')! : 'h2';
      const size = str('size') ?? tag;
      const sizeClass = `atom-${size}`;
      classes = `atom-heading ${sizeClass}${measure}${tone}${align}`;
    } else if (id === 'text') {
      tag = str('as') === 'span' ? 'span' : 'p';
      classes = `atom-text atom-text-${str('size') ?? 'body'}${measure}${tone}${align}`;
    } else {
      tag = str('as') === 'span' ? 'span' : 'p';
      classes = `atom-eyebrow${measure}${tone}${align}`;
    }
    const rest = attrs.slice(1);
    return [`${indent}<${tag} class="${classes}" ${rest.join(' ')}>${escapeJsxText(text ?? '')}</${tag}>`];
  }
  if (id === 'media') {
    // Same structure the React Media emits: caption -> figure frame +
    // figcaption, otherwise a plain frame div. Aspect/bordered are
    // frame classes (atom-media-aspect-16-9), not the generic
    // atom-media--<variant> suffixes, so the class attribute is
    // rebuilt here like the typography primitives above.
    const aspect = (str('aspect') ?? '16/9').replace('/', '-');
    const frameClasses = `atom-media atom-media-aspect-${aspect}${props.bordered === true ? ' atom-media-bordered' : ''}`;
    const img = str('src')
      ? `<img class="atom-media-img" src="${escapeJsxAttr(str('src')!)}" alt="${escapeJsxAttr(str('alt') ?? '')}" />`
      : '';
    const rest = attrs.slice(1);
    const restAttr = rest.length ? ` ${rest.join(' ')}` : '';
    // Without src the frame hosts child nodes (video/code/custom
    // surface), exactly like React Media; caption then describes them.
    const frameInner = img ? [img] : renderChildrenAt(depth + 2);
    if (str('caption')) {
      return [
        `${indent}<figure class="atom-media-figure"${restAttr}>`,
        ...(frameInner.length === 1 && img
          ? [`${indent}  <div class="${frameClasses}">${img}</div>`]
          : [`${indent}  <div class="${frameClasses}">`, ...frameInner, `${indent}  </div>`]),
        `${indent}  <figcaption class="atom-media-caption">${escapeJsxText(str('caption')!)}</figcaption>`,
        `${indent}</figure>`,
      ];
    }
    if (img) return [`${indent}<div class="${frameClasses}"${restAttr}>${img}</div>`];
    return [
      `${indent}<div class="${frameClasses}"${restAttr}>`,
      ...renderChildrenAt(depth + 1),
      `${indent}</div>`,
    ];
  }
  if (id === 'footer') {
    // Same structure the React Footer emits: brand block beside link
    // columns inside one <nav>, legal line in the bottom bar. Column
    // titles are text, not headings, so the outline stays untouched.
    const parsed = parsePlanFooterColumns(str('columns'));
    const rest = attrs.slice(1);
    const restAttr = rest.length ? ` ${rest.join(' ')}` : '';
    const lines = [`${indent}<footer class="atom-footer"${restAttr}>`];
    if (str('brand') || str('description') || parsed.columns) {
      lines.push(`${indent}  <div class="atom-footer-main">`);
      if (str('brand') || str('description')) {
        lines.push(`${indent}    <div class="atom-footer-brand-block">`);
        if (str('brand')) lines.push(`${indent}      <p class="atom-footer-brand">${escapeJsxText(str('brand')!)}</p>`);
        if (str('description')) lines.push(`${indent}      <p class="atom-footer-description">${escapeJsxText(str('description')!)}</p>`);
        lines.push(`${indent}    </div>`);
      }
      if (parsed.columns) {
        // Landmark name follows the plan locale like the React Footer
        // (components/ui/labels.ts footerNav); a bare <nav> is
        // indistinguishable from the page Navbar nav.
        const footerNavLabel = str('aria-label')
          ?? ({ ko: '푸터 탐색', en: 'Footer navigation', ja: 'フッターナビゲーション' } as Record<string, string>)[str('locale') ?? 'ko']
          ?? '푸터 탐색';
        lines.push(`${indent}    <nav class="atom-footer-nav" aria-label="${escapeJsxAttr(footerNavLabel)}">`);
        for (const column of parsed.columns) {
          lines.push(`${indent}      <div class="atom-footer-column">`);
          lines.push(`${indent}        <p class="atom-footer-column-title">${escapeJsxText(column.title)}</p>`);
          lines.push(`${indent}        <ul class="atom-footer-list">`);
          for (const link of column.links) {
            lines.push(`${indent}          <li><a class="atom-footer-link" href="${escapeJsxAttr(link.href)}">${escapeJsxText(link.label)}</a></li>`);
          }
          lines.push(`${indent}        </ul>`);
          lines.push(`${indent}      </div>`);
        }
        lines.push(`${indent}    </nav>`);
      }
      lines.push(`${indent}  </div>`);
    }
    // Child nodes render between the link columns and the copyright
    // bar, like React Footer (newsletter row, legal links).
    lines.push(...renderChildrenAt(depth + 1));
    if (str('copyright')) {
      lines.push(`${indent}  <div class="atom-footer-bottom">`);
      lines.push(`${indent}    <p class="atom-footer-copyright">${escapeJsxText(str('copyright')!)}</p>`);
      lines.push(`${indent}  </div>`);
    }
    lines.push(`${indent}</footer>`);
    return lines;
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
    // Decorative by default; an explicit plan aria-hidden (already in
    // the base attrs) wins instead of duplicating the attribute.
    const hiddenAttr = typeof props['aria-hidden'] === 'boolean' ? '' : ' aria-hidden="true"';
    return [`${indent}<div ${classes.join(' ')}${hiddenAttr}${styleAttr}></div>`];
  }
  if (id === 'avatar') {
    const inner = str('src')
      ? `<img class="atom-avatar-img" src="${escapeJsxAttr(str('src')!)}" alt="${escapeJsxAttr(str('alt') ?? '')}" />`
      : `<span class="atom-avatar-fallback">${escapeJsxText(str('fallback') ?? text ?? '')}</span>`;
    const presence = str('presence')
      ? `<span class="atom-avatar-status atom-avatar-status-${escapeJsxAttr(str('presence')!)}" data-presence="${escapeJsxAttr(str('presence')!)}" role="img" aria-label="${escapeJsxAttr(str('presence')!)}"></span>`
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
      const nameAttr = str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : '';
      const currentAttr = typeof props['aria-current'] === 'boolean' || str('aria-current')
        ? ` aria-current="${escapeJsxAttr(String(props['aria-current']))}"` : '';
      const hint = !off && target === '_blank' ? newTabHint(str('locale')) : '';
      return [`${indent}<a ${attrs.join(' ')}${linkAttrs}${nameAttr}${currentAttr}>${inner}${presence}${hint}</a>`];
    }
    const nameAttr = str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : '';
    const currentAttr = typeof props['aria-current'] === 'boolean' || str('aria-current')
      ? ` aria-current="${escapeJsxAttr(String(props['aria-current']))}"` : '';
    return [`${indent}<span ${attrs.join(' ')}${nameAttr}${currentAttr}>${inner}${presence}</span>`];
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
    // Fill color lives on atom-progress-<variant> (React Progress emits
    // it); manifest "default"/unspecified maps to the primary fill.
    const fill = str('variant') === 'success' || str('variant') === 'warning'
      ? str('variant')
      : 'primary';
    const track = [
      `${indent}<div ${attrs.join(' ')} role="progressbar" ${aria}${name ? ` aria-label="${escapeJsxAttr(name)}"` : ''}>`,
      `${indent}  <span class="atom-progress-bar atom-progress-${fill}${props.indeterminate === true ? ' atom-progress-indeterminate' : ''}"${props.indeterminate === true ? '' : ` style="width: ${pct}%"`}></span>`,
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
    // Inner classes mirror React TabsList/TabsTrigger; without them the
    // generated tab strip has no pill background or active state.
    return [
      `${indent}<div ${attrs.join(' ')}>`,
      `${indent}  <div class="atom-tabs-list" role="tablist"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}>`,
      ...tabs.map((tab, i) => {
        const triggerClass = `atom-tabs-trigger ${i === openIndex ? 'atom-tabs-trigger-active' : 'atom-tabs-trigger-inactive'}`;
        return tab.href
          ? `${indent}    <a class="${triggerClass}" role="tab" aria-selected="${i === openIndex}"${tab.disabled ? ' aria-disabled="true" tabindex="-1"' : ` href="${escapeJsxAttr(tab.href)}"`}>${escapeJsxText(tab.label)}</a>`
          : `${indent}    <button class="${triggerClass}" type="button" role="tab" aria-selected="${i === openIndex}"${tab.disabled ? ' disabled' : ''}>${escapeJsxText(tab.label)}</button>`;
      }),
      `${indent}  </div>`,
      `${indent}</div>`,
    ];
  }
  if (id === 'breadcrumb' || id === 'stepper' || id === 'bottom-nav') {
    const labels = splitLabels(text);
    const current = id === 'stepper' && typeof props.current === 'number' ? props.current : -1;
    // Inner classes mirror the React components (breadcrumb list/item/
    // separator/current, stepper step/dot/label, bottom-nav item/label);
    // bare <li>/<a> markup rendered these surfaces unstyled.
    const crumbSeparator = (i: number) => i > 0
      ? `<span class="atom-breadcrumb-separator" aria-hidden="true">${escapeJsxText(str('separator') ?? '/')}</span>`
      : '';
    const crumbItem = (label: string, href: string | null, i: number, total: number) => {
      const isLast = i === total - 1;
      const inner = isLast || !href
        ? escapeJsxText(label)
        : `<a href="${escapeJsxAttr(href)}">${escapeJsxText(label)}</a>`;
      return `${indent}    <li class="atom-breadcrumb-item${isLast ? ' atom-breadcrumb-current' : ''}"${isLast ? ' aria-current="page"' : ''}>${crumbSeparator(i)}${inner}</li>`;
    };
    const stepItem = (label: string, href: string | undefined, disabled: boolean | undefined, i: number) => {
      const state = current < 0 ? 'upcoming' : i < current ? 'done' : i === current ? 'current' : 'upcoming';
      const inner = `<span class="atom-stepper-dot" aria-hidden="true">${state === 'done' ? '✓' : i + 1}</span><span class="atom-stepper-label">${escapeJsxText(label)}</span>`;
      // A disabled step is not a link: no href to follow, aria-disabled
      // carries the state (anchors have no disabled attribute).
      const body = href && !disabled
        ? `<a class="atom-stepper-link" href="${escapeJsxAttr(href)}">${inner}</a>`
        : href
          ? `<span class="atom-stepper-link" aria-disabled="true">${inner}</span>`
          : inner;
      return `${indent}  <li class="atom-stepper-step${state === 'done' ? ' atom-stepper-done' : state === 'current' ? ' atom-stepper-current' : ''}"${state === 'current' ? ' aria-current="step"' : ''}>${body}</li>`;
    };
    const item = (l: string, i: number) => {
      if (id === 'stepper') return stepItem(l, undefined, undefined, i);
      if (id === 'breadcrumb') return crumbItem(l, '#', i, labels.length);
      return `${indent}  <a class="atom-bottom-nav-item" href="#"><span class="atom-bottom-nav-label">${escapeJsxText(l)}</span></a>`;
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
        return crumbItem(o.value, o.label === o.value ? null : o.label, i, structured.length);
      }
      const cur = str('active') === o.value ? ' aria-current="page"' : '';
      // The badge count joins the accessible name (locale wording like
      // components/ui/labels.ts badgeCount); the pill itself is hidden
      // from assistive tech so the number is not read twice.
      const badgePill = o.badge
        ? `<span class="atom-bottom-nav-badge" aria-hidden="true">${escapeJsxText(o.badge)}</span>`
        : '';
      const badgeName = o.badge
        ? ` aria-label="${escapeJsxAttr(`${o.label}, ${/^\d+$/.test(o.badge)
          ? ({ ko: `새 알림 ${o.badge}개`, en: `${o.badge} new notifications`, ja: `新着${o.badge}件` } as Record<string, string>)[str('locale') ?? 'ko'] ?? `새 알림 ${o.badge}개`
          : o.badge}`)}"`
        : '';
      const labelHtml = o.badge
        ? `<span class="atom-bottom-nav-label-row"><span class="atom-bottom-nav-label">${escapeJsxText(o.label)}</span>${badgePill}</span>`
        : `<span class="atom-bottom-nav-label">${escapeJsxText(o.label)}</span>`;
      // A disabled tab is not a link: no href to follow, aria-disabled
      // carries the state (anchors have no disabled attribute). Items sit
      // directly in the nav like React BottomNav: a <ul> wrapper would
      // become the single flex child and break the item layout.
      return o.disabled
        ? `${indent}  <span class="atom-bottom-nav-item" data-value="${escapeJsxAttr(o.value)}" aria-disabled="true"${badgeName}>${labelHtml}</span>`
        : `${indent}  <a class="atom-bottom-nav-item" href="${escapeJsxAttr(o.href ?? '#')}" data-value="${escapeJsxAttr(o.value)}"${cur}${badgeName}>${labelHtml}</a>`;
    });
    const stepperLines = structured?.map((o, i) => stepItem(o.label, o.href, o.disabled, i));
    const inner = id === 'stepper'
      ? (stepperLines ?? labels.map(item))
      : id === 'breadcrumb'
        ? [`${indent}  <ol class="atom-breadcrumb-list">`, ...(structuredLines ?? labels.map(item)), `${indent}  </ol>`]
        : (structuredLines ?? labels.map(item));
    return [`${indent}<${tag} ${attrs.join(' ')} aria-label="${escapeJsxAttr(landmarkLabel)}">`, ...inner, `${indent}</${tag}>`];
  }
  if (id === 'chart') {
    const points = parsePlanChartData(props.data).points ?? [];
    const busy = props.loading === true;
    const stateText = busy
      ? (str('loadingText') ?? planDefaultLabel(str('locale'), 'chartLoading'))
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
        // Inner classes mirror React Tree (item/node/toggle/label/
        // children); bare <li> rows rendered unstyled with no indent,
        // selected highlight, or label ellipsis.
        const nodeClass = `atom-tree-node${cur ? ' is-selected' : ''}${n.disabled ? ' is-disabled' : ''}`;
        // Linked nodes are real anchors; a disabled link drops its href.
        const label = n.href && !n.disabled
          ? `<a class="atom-tree-label atom-tree-link" href="${escapeJsxAttr(n.href)}">${escapeJsxText(n.label)}</a>`
          : n.href
            ? `<span class="atom-tree-label atom-tree-link" aria-disabled="true">${escapeJsxText(n.label)}</span>`
            : `<span class="atom-tree-label">${escapeJsxText(n.label)}</span>`;
        if (!n.children) {
          return [`${pad}<li class="atom-tree-item" role="treeitem"${cur}${dis}><div class="${nodeClass}"><span class="atom-tree-toggle-spacer" aria-hidden="true"></span>${label}</div></li>`];
        }
        const expanded = (str('defaultExpandedIds') ?? '').split(',').includes(n.id);
        return [
          `${pad}<li class="atom-tree-item" role="treeitem"${cur}${dis} aria-expanded="${expanded}"><div class="${nodeClass}"><span class="atom-tree-toggle${expanded ? ' is-expanded' : ''}" aria-hidden="true">▶</span>${label}</div>`,
          `${pad}  <ul class="atom-tree-list atom-tree-children" role="group">`,
          ...renderTree(n.children, depth + 2),
          `${pad}  </ul>`,
          `${pad}</li>`,
        ];
      });
    const busy = props.loading === true;
    return [
      `${indent}<ul ${attrs.join(' ')} role="tree"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${busy ? ' aria-busy="true"' : ''}>`,
      ...(nodes.length === 0 && busy
        ? [`${indent}  <li class="atom-tree-loading" role="status">${escapeJsxText(str('loadingText') ?? planDefaultLabel(str('locale'), 'loading'))}</li>`]
        : nodes.length === 0 && str('emptyText')
          ? [`${indent}  <li class="atom-tree-empty" role="status">${escapeJsxText(str('emptyText')!)}</li>`]
          : renderTree(nodes, depth + 1)),
      `${indent}</ul>`,
    ];
  }
  if (id === 'command-palette') {
    const items = parsePlanOptions(props.items, 'items', undefined, { allowHref: true }).options ?? [];
    const busy = props.loading === true;
    // React renders a combobox search input above the listbox, with
    // the plan placeholder (locale default otherwise) and the dialog
    // named by aria-label / the locale palette name — static markup
    // shipped only the list, so there was nothing to type into and
    // the placeholder doubled as the dialog name.
    const locale = str('locale');
    const placeholder = str('placeholder')
      ?? (locale === 'en' ? 'Search commands…' : locale === 'ja' ? 'コマンドを検索…' : '명령 검색…');
    const dialogLabel = str('aria-label')
      ?? (locale === 'en' ? 'Command palette' : locale === 'ja' ? 'コマンドパレット' : '명령 팔레트');
    const listId = nextGeneratedId(ctx, 'atom-command-list');
    return [
      `${indent}<div ${attrs.join(' ')} role="dialog" aria-modal="true" aria-label="${escapeJsxAttr(dialogLabel)}">`,
      `${indent}  <input class="atom-command-palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="${listId}" aria-label="${escapeJsxAttr(placeholder)}" placeholder="${escapeJsxAttr(placeholder)}" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" enterkeyhint="go" />`,
      // Inner classes mirror React CommandPalette (list/item/loading/
      // empty); bare <li> rows rendered unstyled.
      `${indent}  <ul id="${listId}" class="atom-command-palette-list" role="listbox"${busy ? ' aria-busy="true"' : ''}>`,
      ...(busy
        ? [`${indent}    <li class="atom-command-palette-loading" role="status">${escapeJsxText(str('loadingText') ?? planDefaultLabel(str('locale'), 'commandLoading'))}</li>`]
        : items.map((o) => o.href
          ? (o.disabled
            ? `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}" aria-disabled="true"><a class="atom-command-palette-item" aria-disabled="true">${escapeJsxText(o.label)}</a></li>`
            : `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}"><a class="atom-command-palette-item" href="${escapeJsxAttr(o.href)}">${escapeJsxText(o.label)}</a></li>`)
          : `${indent}    <li role="option" data-value="${escapeJsxAttr(o.value)}"${o.disabled ? ' aria-disabled="true"' : ''}><button type="button" class="atom-command-palette-item"${o.disabled ? ' disabled' : ''}>${escapeJsxText(o.label)}</button></li>`)),
      ...(!busy && items.length === 0 && str('emptyText')
        ? [`${indent}    <li class="atom-command-palette-empty">${escapeJsxText(str('emptyText')!)}</li>`] : []),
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
      `${indent}<div ${[...attrs, ...range].join(' ')} role="group"${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${props.required === true ? ' aria-required="true"' : ''}${calError ? ' aria-invalid="true"' : ''}${describedBy ? ` aria-describedby="${escapeJsxAttr(describedBy)}"` : ''}>`,
      ...(str('name')
        ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(selected ?? '')}" />`]
        : []),
      ...(selected
        ? [`${indent}  <time datetime="${escapeJsxAttr(selected)}" aria-current="date">${escapeJsxText(selected)}</time>`]
        : []),
      ...(calError
        ? [`${indent}  <span class="atom-field-error" id="${escapeJsxAttr(messageId!)}">${escapeJsxText(calError)}</span>`]
        : calHelp
          ? [`${indent}  <span class="atom-field-help" id="${escapeJsxAttr(messageId!)}">${escapeJsxText(calHelp)}</span>`]
          : []),
      `${indent}</div>`,
    ];
  }
  return null;
}
