// HTML/Vue emitters: renderHtmlNode builds shared attrs/field state,
// then delegates per-component markup to htmlForm/htmlDisplay/htmlStructured.
import type { CompositionNode, CompositionPlan } from '../../../packages/figma-plugin/src/compositionPlan';
import {
  parsePlanChartData,
  parsePlanOptions,
  parsePlanTabLabels,
  parsePlanTable,
  parsePlanTreeData,
  type PlanTabLabel,
  type PlanTreeNode,
} from '../../../packages/figma-plugin/src/planOptions';
import type { AtomManifest } from '../atomManifest';
import { escapeJsxAttr, escapeJsxText, planLayoutCss } from './shared';
import { HTML_ELEMENT, HTML_FORM_CONTROLS, HTML_NO_TEXT, htmlClasses, htmlContext, htmlLayoutStyle, localPropAttrs, newTabHint, nextGeneratedId, planHeaderComment, type HtmlContext, type HtmlNodeContext } from './htmlShared';
import { renderHtmlFormControl } from './htmlForm';
import { renderHtmlDisplay } from './htmlDisplay';
import { renderHtmlStructured } from './htmlStructured';

function renderHtmlNode(
  node: CompositionNode, depth: number, ctx: HtmlContext,
): string[] {
  const indent = '  '.repeat(depth);
  const id = node.component;
  const props = node.props ?? {};
  const text = typeof props.children === 'string' ? props.children : null;
  const childNodes = [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
  const attrs: string[] = [
    `class="${htmlClasses(node)}"`,
    `data-atom-component="${escapeJsxAttr(id)}"`,
  ];
  const style = htmlLayoutStyle(node);
  // Sidebar width merges into this same style attribute below; a second
  // style attribute would be invalid HTML and browsers drop it.
  let styleAttrIndex = -1;
  if (style) {
    styleAttrIndex = attrs.length;
    attrs.push(`style="${escapeJsxAttr(style)}"`);
  }
  // Descriptive aria references survive into static markup: a Tree
  // named by the heading above it. Form controls and Calendar merge
  // the external describedby with their helper/error message id
  // instead, so the base attrs carry it only for other roots (no
  // duplicate attribute).
  if (typeof props['aria-labelledby'] === 'string') {
    attrs.push(`aria-labelledby="${escapeJsxAttr(props['aria-labelledby'])}"`);
  }
  if (typeof props['aria-describedby'] === 'string' && !HTML_FORM_CONTROLS.has(id) && id !== 'calendar') {
    attrs.push(`aria-describedby="${escapeJsxAttr(props['aria-describedby'])}"`);
  }
  // The rest of the descriptive aria set survives the same way:
  // aria-hidden hides a decorative skeleton, details/errormessage point
  // at sibling text, live/atomic/relevant tune a status root.
  for (const key of ['aria-details', 'aria-errormessage', 'aria-live', 'aria-relevant', 'aria-roledescription', 'aria-keyshortcuts'] as const) {
    if (typeof props[key] === 'string') {
      attrs.push(`${key}="${escapeJsxAttr(props[key])}"`);
    }
  }
  for (const key of ['aria-hidden', 'aria-atomic'] as const) {
    if (typeof props[key] === 'boolean') {
      attrs.push(`${key}="${props[key]}"`);
    }
  }
  // Subtree language/direction survive into static markup the same way:
  // lang="ja" on a Japanese Calendar inside a Korean page.
  if (typeof props.lang === 'string') {
    attrs.push(`lang="${escapeJsxAttr(props.lang)}"`);
  }
  if (typeof props.dir === 'string') {
    attrs.push(`dir="${escapeJsxAttr(props.dir)}"`);
  }
  // Mounted-but-hidden / inert subtree state survives into static
  // markup as the native boolean attributes.
  if (props.hidden === true) attrs.push('hidden');
  if (props.inert === true) attrs.push('inert');
  // Focus order survives as the native tabindex attribute (scrollable
  // region 0 / programmatic target -1; validation rejects positives).
  if (props.tabIndex === -1 || props.tabIndex === 0) {
    attrs.push(`tabindex="${props.tabIndex}"`);
  }
  // Every component anchors by plan id (the manifest registers `id` as
  // a common prop): a landing Section id="pricing" is the Navbar/Footer
  // #pricing target, a Card/Table id is the deep-link target. Group
  // controls carry it on the group root here; single form controls get
  // it from fieldId wiring below (attrs and controlAttrs land on the
  // same element there, so pushing it here too would duplicate it).
  if ((!HTML_FORM_CONTROLS.has(id) || id === 'radio' || id === 'toggle-group' || id === 'rating')
    && typeof props.id === 'string') {
    attrs.push(`id="${escapeJsxAttr(props.id)}"`);
  }
  // Dialog dismissal opt-outs have no static-markup behavior, but the
  // requirement must survive into the HTML for whoever wires behavior.
  if (id === 'modal' || id === 'sheet' || id === 'offcanvas' || id === 'command-palette') {
    if (props.closeOnBackdrop === false) attrs.push('data-close-on-backdrop="false"');
    if (props.closeOnEscape === false) attrs.push('data-close-on-escape="false"');
  }
  // Overlay/feedback behavior with no static-markup equivalent must still
  // survive for whoever wires behavior: tooltip side, drawer placement,
  // hidden close button, toast auto-dismiss. live is native aria-live.
  if (id === 'tooltip' && typeof props.position === 'string') {
    attrs.push(`data-position="${escapeJsxAttr(props.position)}"`);
  }
  if (id === 'offcanvas' && typeof props.placement === 'string') {
    attrs.push(`data-placement="${escapeJsxAttr(props.placement)}"`);
  }
  if ((id === 'offcanvas' || id === 'toast' || id === 'modal' || id === 'sheet' || id === 'alert') && props.showCloseButton === false) {
    attrs.push('data-show-close-button="false"');
  }
  if (id === 'toast' && typeof props.duration === 'number') {
    attrs.push(`data-duration="${props.duration}"`);
  }
  if ((id === 'alert' || id === 'toast') && typeof props.live === 'string'
    && typeof props['aria-live'] !== 'string') {
    attrs.push(`aria-live="${escapeJsxAttr(props.live)}"`);
  }
  // Layout/navigation structure with no static-markup equivalent must
  // still survive for whoever wires behavior: interactive card, dropped
  // gutters/centering, vertical fluid nav, pinned borderless navbar,
  // collapsed sidebar. Landmark names are native aria-label.
  if (id === 'card' && (props.interactive === true || typeof props.href === 'string')) attrs.push('data-interactive="true"');
  // Group clear buttons have no static-markup behavior, but the
  // requirement must survive for whoever wires the filter bar.
  if ((id === 'rating' || id === 'toggle-group' || id === 'calendar') && props.clearable === true) attrs.push('data-clearable="true"');
  if (id === 'container' && props.gutters === false) attrs.push('data-gutters="false"');
  if (id === 'container' && props.center === false) attrs.push('data-center="false"');
  if (id === 'nav' && typeof props.orientation === 'string') {
    attrs.push(`data-orientation="${escapeJsxAttr(props.orientation)}"`);
  }
  if (id === 'nav' && props.fluid === true) attrs.push('data-fluid="true"');
  if (id === 'navbar' && props.sticky === true) attrs.push('data-sticky="true"');
  if (id === 'navbar' && props.bordered === false) attrs.push('data-bordered="false"');
  if (id === 'sidebar' && props.collapsed === true) attrs.push('data-collapsed="true"');
  if (id === 'sidebar') {
    // Static markup shows the current width inline, mirroring React
    // Sidebar: collapsed wins over width/size and defaults to 72px,
    // expanded uses the explicit width or the size class. The other
    // state's width stays in a data attribute for whoever wires the
    // toggle; it must never become the current width.
    const width = typeof props.width === 'string' ? props.width : null;
    const collapsedWidth = typeof props.collapsedWidth === 'string' ? props.collapsedWidth : null;
    const current = props.collapsed === true ? collapsedWidth ?? '72px' : width;
    if (current) {
      if (styleAttrIndex >= 0) {
        attrs[styleAttrIndex] = attrs[styleAttrIndex].replace(
          /"$/, `; width:${escapeJsxAttr(current)}"`,
        );
      } else {
        attrs.push(`style="width:${escapeJsxAttr(current)}"`);
      }
    }
    if (collapsedWidth && props.collapsed !== true) {
      attrs.push(`data-collapsed-width="${escapeJsxAttr(collapsedWidth)}"`);
    }
    if (width && props.collapsed === true) {
      attrs.push(`data-width="${escapeJsxAttr(width)}"`);
    }
  }
  // Nav/Sidebar landmarks carry the React locale default name when the
  // plan does not name them (components/ui/labels.ts); a bare <nav> or
  // <aside> is indistinguishable from the page's other landmarks. An
  // explicit aria-label is appended once by the generic container
  // emitter below, so pre-pushing it here (as navbar/nav/sidebar used
  // to) emitted the attribute twice — invalid HTML, and a Vue
  // template compile error.
  if ((id === 'nav' || id === 'sidebar')
    && typeof props['aria-label'] !== 'string'
    && typeof props['aria-labelledby'] !== 'string') {
    const LANDMARK_DEFAULTS: Record<string, Record<string, string>> = {
      nav: { ko: '탐색', en: 'Navigation', ja: 'ナビゲーション' },
      sidebar: { ko: '사이드바', en: 'Sidebar', ja: 'サイドバー' },
    };
    const locale = typeof props.locale === 'string' ? props.locale : 'ko';
    const name = LANDMARK_DEFAULTS[id][locale] ?? LANDMARK_DEFAULTS[id].ko;
    attrs.push(`aria-label="${escapeJsxAttr(name)}"`);
  }
  // Display toggles with no static-markup equivalent must still survive:
  // decluttered chart, custom breadcrumb divider, token-select without
  // swatch/var-id/value decorations. A disabled chart is aria-disabled
  // (figure has no disabled attribute).
  if (id === 'chart') {
    if (props.showGrid === false) attrs.push('data-show-grid="false"');
    if (props.showPoints === false) attrs.push('data-show-points="false"');
    if (props.showLabels === false) attrs.push('data-show-labels="false"');
    if (props.showTooltip === false) attrs.push('data-show-tooltip="false"');
    if (props.disabled === true) attrs.push('aria-disabled="true"');
    // Token-variable colors have no static-markup rendering, but the
    // requirement must survive for whoever wires the chart.
    for (const [key, attr] of [['strokeColor', 'data-stroke-color'], ['fillColor', 'data-fill-color'], ['gridColor', 'data-grid-color']] as const) {
      if (typeof props[key] === 'string') attrs.push(`${attr}="${escapeJsxAttr(props[key] as string)}"`);
    }
    // React Chart sizes its surface with style height (default 200);
    // a plan height must size the static figure the same way, merged
    // into the layout style attribute when one exists.
    if (typeof props.height === 'number') {
      if (styleAttrIndex >= 0) {
        attrs[styleAttrIndex] = attrs[styleAttrIndex].replace(
          /"$/, `; height:${props.height}px"`,
        );
      } else {
        attrs.push(`style="height:${props.height}px"`);
      }
    }
  }
  // ThemeSwitcher initial/display state has no static-markup behavior,
  // but the requirement must survive for whoever wires behavior.
  if (id === 'theme-switcher') {
    if (typeof props.defaultThemeId === 'string') {
      attrs.push(`data-default-theme-id="${escapeJsxAttr(props.defaultThemeId)}"`);
    }
    if (typeof props.label === 'string') {
      attrs.push(`data-label="${escapeJsxAttr(props.label)}"`);
    }
    if (props.showModeBadge === false) attrs.push('data-show-mode-badge="false"');
    if (props.persistKey === false) attrs.push('data-persist-key="false"');
    else if (typeof props.persistKey === 'string') {
      attrs.push(`data-persist-key="${escapeJsxAttr(props.persistKey)}"`);
    }
  }
  if (id === 'breadcrumb' && typeof props.separator === 'string') {
    attrs.push(`data-separator="${escapeJsxAttr(props.separator)}"`);
  }
  if (id === 'token-select') {
    if (props.showColorSwatch === false) attrs.push('data-show-color-swatch="false"');
    if (props.showVarId === false) attrs.push('data-show-var-id="false"');
    if (props.showValueBadge === false) attrs.push('data-show-value-badge="false"');
  }
  const str = (key: string) => (typeof props[key] === 'string' ? props[key] as string : null);
  const label = str('label') ?? (HTML_FORM_CONTROLS.has(id) ? text : null);
  const helperText = str('helperText');
  const error = str('error');
  // Checkbox description is visible text under the label (React
  // atom-checkbox-description), not a tooltip: it needs its own
  // element and a describedby slot like the message.
  const description = id === 'checkbox' ? str('description') : null;
  let fieldId: string | null = null;
  if (HTML_FORM_CONTROLS.has(id) && typeof props.id === 'string') {
    // The plan id wins over a generated one: external labels,
    // error-summary links, and aria-describedby in sibling nodes point
    // at it, and React codegen already emits it as-is.
    fieldId = props.id;
  } else if (HTML_FORM_CONTROLS.has(id) && (label || helperText || error || description)) {
    fieldId = nextGeneratedId(ctx, 'atom-field', [
      ...(error || helperText ? ['-message'] : []),
      ...(description ? ['-description'] : []),
      ...(id === 'token-select' && typeof props.options === 'string' && props.options ? ['-options'] : []),
    ]);
  }
  // Calendar is not a form control, but its error/helperText is the
  // same field message (React Calendar: atom-calendar-<uid>-message
  // merged into the group aria-describedby). Without an id here the
  // static message was unreferenced: aria-invalid with no announced
  // reason. Plan id wins; otherwise generate a collision-free base.
  const calendarMessageId = id === 'calendar' && (error || helperText)
    ? `${typeof props.id === 'string' ? props.id : nextGeneratedId(ctx, 'atom-calendar', ['-message'])}-message`
    : null;
  const messageId = fieldId && (error || helperText) ? `${fieldId}-message` : calendarMessageId;
  const descriptionId = fieldId && description ? `${fieldId}-description` : null;
  const describedBy = [str('aria-describedby'), descriptionId, messageId].filter(Boolean).join(' ') || null;

  const controlAttrs = (): string[] => {
    const out: string[] = [];
    // plan id is author input: escape like every other attribute,
    // or a quote in it breaks out into attribute injection.
    if (fieldId) out.push(`id="${escapeJsxAttr(fieldId)}"`);
    if (str('name')) out.push(`name="${escapeJsxAttr(str('name')!)}"`);
    // Association with a form the control lives outside of (modal
    // footer, sticky bar) must survive into static markup or the
    // value silently never submits.
    if (str('form')) out.push(`form="${escapeJsxAttr(str('form')!)}"`);
    if (str('placeholder')) out.push(`placeholder="${escapeJsxAttr(str('placeholder')!)}"`);
    if (str('aria-label')) out.push(`aria-label="${escapeJsxAttr(str('aria-label')!)}"`);
    if (props.required === true) out.push('required', 'aria-required="true"');
    // React Input: status disabled/loading disables the field itself;
    // the atom-status--* class alone leaves it keyboard-editable.
    const statusOff = id === 'input' && (props.status === 'disabled' || props.status === 'loading');
    if (props.disabled === true || statusOff) out.push('disabled');
    if (props.autoFocus === true && props.disabled !== true && !statusOff) out.push('autofocus');
    // Native readonly only works on text-like inputs/textarea; select,
    // checkbox, switch and range ignore it, so those carry aria-readonly
    // (and, unlike disabled, still submit their value).
    if (props.readOnly === true) {
      out.push(['input', 'textarea', 'date-picker', 'token-select'].includes(id)
        ? 'readonly' : 'aria-readonly="true"');
    }
    if (error) out.push('aria-invalid="true"');
    if (describedBy) out.push(`aria-describedby="${escapeJsxAttr(describedBy)}"`);
    return out;
  };
  const wrapField = (controlLines: string[]): string[] => {
    if (!fieldId) return controlLines;
    const lines: string[] = [];
    if (label) {
      lines.push(`${indent}<label class="atom-field-label" for="${escapeJsxAttr(fieldId)}">${escapeJsxText(label)}${props.required === true ? ' <span aria-hidden="true">*</span>' : ''}</label>`);
    }
    lines.push(...controlLines);
    if (description && descriptionId) {
      lines.push(`${indent}<p class="atom-checkbox-description" id="${escapeJsxAttr(descriptionId)}">${escapeJsxText(description)}</p>`);
    }
    if (error || helperText) {
      lines.push(`${indent}<p class="${error ? 'atom-field-error' : 'atom-field-help'}" id="${escapeJsxAttr(messageId!)}">${escapeJsxText((error ?? helperText)!)}</p>`);
    }
    return lines;
  };
  // Local components have no static-markup equivalent; preserve their
  // scalar props as data-atom-prop-* instead of an empty box.
  attrs.push(...localPropAttrs(node, ctx, attrs));
  // Author data-* hooks (data-testid, analytics) survive into static
  // markup on the component root. Merged last so an emitter-owned
  // data-* behavior marker (data-center, data-label, …) is never
  // duplicated by an author prop of the same name.
  for (const [key, value] of Object.entries(props)) {
    if (!/^data-[a-z][a-z0-9-]*$/.test(key) || key === 'data-atom-component') continue;
    if (attrs.some((a) => a.startsWith(`${key}=`))) continue;
    if (typeof value === 'string' && value) attrs.push(`${key}="${escapeJsxAttr(value)}"`);
    else if (typeof value === 'number' || typeof value === 'boolean') attrs.push(`${key}="${value}"`);
  }
  const options = () => parsePlanOptions(props.options).options ?? [];

  const context: HtmlNodeContext = {
    node, depth, ctx, indent, id, props, text, childNodes, attrs, str,
    label, helperText, error, fieldId, messageId, describedBy,
    controlAttrs, wrapField, options,
    renderChildrenAt: (childDepth) =>
      childNodes.flatMap((child) => renderHtmlNode(child, childDepth, ctx)),
  };
  const delegated = renderHtmlFormControl(context)
    ?? renderHtmlDisplay(context)
    ?? renderHtmlStructured(context);
  if (delegated) return delegated;


  // Generic container / display component. Container/Layout `as` picks
  // the semantic element (validation restricts it to sectioning/landmark/form
  // tags; re-check here so an unvalidated plan cannot inject a tag name).
  const semanticAs = (id === 'container' || id === 'layout')
    && typeof props.as === 'string'
    && ['div', 'section', 'main', 'article', 'aside', 'nav', 'header', 'footer', 'form'].includes(props.as)
    ? props.as
    : null;
  // A link card/badge is an anchor, not a section/span: href/target/rel
  // survive, _blank merges noopener noreferrer, disabled drops href
  // (anchors have no disabled attribute) and leaves the tab order.
  // A removable badge keeps the span wrapper even with href: the × button
  // cannot nest inside the anchor, so the link renders beside it below.
  const badgeRemovableLink = id === 'badge' && props.removable === true && typeof props.href === 'string';
  const cardHref = ((id === 'card' || id === 'badge') && typeof props.href === 'string' && !badgeRemovableLink) ? props.href : null;
  const tag = cardHref !== null ? 'a' : semanticAs ?? HTML_ELEMENT[id] ?? 'div';
  // React Badge: status="disabled" is inert like disabled (href dropped,
  // remove button disabled); Card has no such status behavior.
  const badgeInert = id === 'badge' && (props.disabled === true || props.status === 'disabled');
  let cardLinkAttrs = '';
  if (cardHref !== null) {
    if (props.disabled === true || badgeInert) {
      cardLinkAttrs = ' aria-disabled="true" tabindex="-1"';
    } else {
      const target = str('target');
      const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
      if (target === '_blank') {
        for (const token of ['noopener', 'noreferrer']) {
          if (!relTokens.includes(token)) relTokens.push(token);
        }
      }
      cardLinkAttrs = ` href="${escapeJsxAttr(cardHref)}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}${props.download === true ? ' download=""' : typeof props.download === 'string' ? ` download="${escapeJsxAttr(props.download)}"` : ''}`;
    }
  }
  const role = id === 'alert' ? ' role="alert"'
    : id === 'toast' ? ' role="status"'
    : (id === 'modal' || id === 'sheet' || id === 'offcanvas') ? ' role="dialog" aria-modal="true"'
    : '';
  const ariaLabel = str('aria-label') ?? ((id === 'modal' || id === 'sheet' || id === 'offcanvas') ? str('title') : null);
  const currentAttr = (id === 'card' || id === 'badge')
    && (typeof props['aria-current'] === 'boolean' || str('aria-current'))
    ? ` aria-current="${escapeJsxAttr(String(props['aria-current']))}"` : '';
  // Dialogs ship their trigger: React Modal/Sheet/Offcanvas render a
  // trigger Button (aria-haspopup=dialog) beside the panel, but static
  // markup dropped the plan trigger label, leaving a dialog nothing
  // can open. Wire aria-controls to the dialog id (generated when the
  // plan has none, avoiding ids the plan already claimed).
  const isDialog = id === 'modal' || id === 'sheet' || id === 'offcanvas';
  const dialogTrigger = isDialog ? str('trigger') : null;
  let dialogId = isDialog && typeof props.id === 'string' ? props.id : null;
  if (dialogTrigger && !dialogId) {
    dialogId = nextGeneratedId(ctx, `atom-${id}`);
    attrs.push(`id="${escapeJsxAttr(dialogId)}"`);
  }
  const open = `${indent}<${tag} ${attrs.join(' ')}${cardLinkAttrs}${role}${ariaLabel ? ` aria-label="${escapeJsxAttr(ariaLabel)}"` : ''}${badgeRemovableLink ? '' : currentAttr}>`;
  const lines = dialogTrigger
    ? [`${indent}<button type="button" class="atom-btn atom-btn-primary" aria-haspopup="dialog" aria-expanded="false" aria-controls="${escapeJsxAttr(dialogId!)}">${escapeJsxText(dialogTrigger)}</button>`, open]
    : [open];
  if ((id === 'alert' || id === 'toast' || id === 'modal' || id === 'sheet' || id === 'offcanvas') && str('title')) {
    lines.push(`${indent}  <p class="atom-${id}-title">${escapeJsxText(str('title')!)}</p>`);
  }
  if ((id === 'alert' || id === 'toast' || id === 'offcanvas') && str('description')) {
    // Alert's shipped description class is atom-alert-body (React
    // Alert); toast/offcanvas use their -description classes.
    const descClass = id === 'alert' ? 'atom-alert-body' : `atom-${id}-description`;
    lines.push(`${indent}  <p class="${descClass}">${escapeJsxText(str('description')!)}</p>`);
  }
  if (id === 'alert' && props.showCloseButton === true) {
    // Alert has no close button by default (unlike toast/modal), so
    // showCloseButton=true must emit the real × markup, labeled like
    // the React atomLabels(locale).close.
    const locale = str('locale');
    const label = locale === 'en' ? 'Close' : locale === 'ja' ? '閉じる' : '닫기';
    lines.push(`${indent}  <button type="button" class="atom-alert-close" aria-label="${label}"><span aria-hidden="true">×</span></button>`);
  }
  if (isDialog && props.showCloseButton !== false) {
    // Dialogs show their close button by default in React
    // (showCloseButton=true), so static markup must carry the real
    // button unless opted out; label mirrors atomLabels(locale).close.
    const locale = str('locale');
    const label = locale === 'en' ? 'Close' : locale === 'ja' ? '閉じる' : '닫기';
    lines.push(`${indent}  <button type="button" class="atom-${id}-close" aria-label="${label}"><span aria-hidden="true">×</span></button>`);
  }
  if (id === 'toast' && props.showCloseButton !== false) {
    // Toast shows its close button by default in React (unlike alert),
    // so static markup must carry the real button unless opted out;
    // the label mirrors atomLabels(locale).notificationClose.
    const locale = str('locale');
    const label = locale === 'en' ? 'Dismiss notification' : locale === 'ja' ? '通知を閉じる' : '알림 닫기';
    lines.push(`${indent}  <button type="button" class="atom-toast-close" aria-label="${label}"><span aria-hidden="true">×</span></button>`);
  }
  if (id === 'tooltip' && str('content')) {
    // Mirror React Tooltip: bubble class + position class (default top)
    // inside the atom-tooltip-wrapper root, or the content renders as
    // bare inline text with no bubble styling or placement.
    const position = str('position') === 'bottom' ? 'bottom' : 'top';
    lines.push(`${indent}  <span class="atom-tooltip-bubble atom-tooltip-${position}" role="tooltip">${escapeJsxText(str('content')!)}</span>`);
  }
  if (badgeRemovableLink && text) {
    const target = str('target');
    const relTokens = (str('rel') ?? '').split(/\s+/).filter(Boolean);
    if (target === '_blank') {
      for (const token of ['noopener', 'noreferrer']) {
        if (!relTokens.includes(token)) relTokens.push(token);
      }
    }
    const linkAttrs = badgeInert
      ? ' aria-disabled="true" tabindex="-1"'
      : ` href="${escapeJsxAttr(String(props.href))}"${target ? ` target="${escapeJsxAttr(target)}"` : ''}${relTokens.length ? ` rel="${escapeJsxAttr(relTokens.join(' '))}"` : ''}`;
    const hint = !badgeInert && target === '_blank' ? newTabHint(str('locale')) : '';
    lines.push(`${indent}  <a class="atom-badge-link"${linkAttrs}${currentAttr}>${escapeJsxText(text)}${hint}</a>`);
  } else if (text && !HTML_NO_TEXT.has(id)) lines.push(`${indent}  ${escapeJsxText(text)}`);
  if (id === 'badge' && props.removable === true) {
    // Removable chip: the × button is real markup (wire its click to
    // filter state); aria-label mirrors the React removeLabel default.
    const locale = str('locale');
    const fallback = text
      ? (locale === 'en' ? `Remove ${text}` : locale === 'ja' ? `${text}を削除` : `${text} 제거`)
      : (locale === 'en' ? 'Remove' : locale === 'ja' ? '削除' : '제거');
    const label = str('removeLabel') ?? fallback;
    lines.push(`${indent}  <button type="button" class="atom-badge-remove" aria-label="${escapeJsxAttr(label)}"${badgeInert ? ' disabled' : ''}><span aria-hidden="true">×</span></button>`);
  }
  for (const child of childNodes) lines.push(...renderHtmlNode(child, depth + 1, ctx));
  if (cardHref !== null && props.disabled !== true && !badgeInert && str('target') === '_blank') {
    lines.push(`${indent}  ${newTabHint(str('locale'))}`);
  }
  lines.push(`${indent}</${tag}>`);
  return lines;
}

/** Root markup, wrapped in the plan-level layout frame when declared. */
function renderPlanBody(plan: CompositionPlan, depth: number, manifest: AtomManifest): string[] {
  const layoutCss = planLayoutCss(plan.layout);
  if (layoutCss.length === 0) return renderHtmlNode(plan.root, depth, htmlContext(plan, manifest));
  const indent = '  '.repeat(depth);
  const style = layoutCss.map(([prop, value]) => `${prop}: ${value}`).join('; ');
  return [
    `${indent}<div style="${style}">`,
    ...renderHtmlNode(plan.root, depth + 1, htmlContext(plan, manifest)),
    `${indent}</div>`,
  ];
}

/** Emits pure semantic HTML (.atom-* classes) from a validated plan. */
export function planToHtmlCode(plan: CompositionPlan, manifest: AtomManifest): string {
  const body = renderPlanBody(plan, 0, manifest);
  return [...planHeaderComment(plan, manifest, 'html'), ...body, ''].join('\n');
}

/** Emits a Vue 3 single-file component from a validated plan. */
export function planToVueCode(plan: CompositionPlan, manifest: AtomManifest): string {
  const body = renderPlanBody(plan, 1, manifest);
  return [
    ...planHeaderComment(plan, manifest, 'vue'),
    '<script setup lang="ts">',
    '// Static markup generated from the composition plan; wire state/handlers here.',
    '</script>',
    '',
    '<template>',
    ...body,
    '</template>',
    '',
  ].join('\n');
}

