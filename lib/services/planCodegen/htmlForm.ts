// Native form-control HTML renderers (work without JS).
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

export function renderHtmlFormControl(c: HtmlNodeContext): string[] | null {
  const { node, depth, ctx, indent, id, props, text, childNodes, attrs, str, label, helperText, error, fieldId, messageId, describedBy, controlAttrs, wrapField, options } = c;
  // Form controls: real native elements so the markup works without JS.
  if (id === 'input' || id === 'date-picker' || id === 'token-select') {
    const type = id === 'date-picker' ? 'date' : (str('inputType') ?? 'text');
    const extra = [
      ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : []),
      ...(str('min') ? [`min="${escapeJsxAttr(str('min')!)}"`] : []),
      ...(str('max') ? [`max="${escapeJsxAttr(str('max')!)}"`] : []),
      ...(typeof props.maxLength === 'number' ? [`maxlength="${props.maxLength}"`] : []),
      ...(typeof props.minLength === 'number' ? [`minlength="${props.minLength}"`] : []),
      ...(str('pattern') ? [`pattern="${escapeJsxAttr(str('pattern')!)}"`] : []),
      ...(str('accept') ? [`accept="${escapeJsxAttr(str('accept')!)}"`] : []),
      ...(props.multiple === true ? ['multiple'] : []),
      ...((id === 'input' || id === 'date-picker' || id === 'token-select') && props.clearable === true ? ['data-clearable="true"'] : []),
      ...(id === 'input' && props.passwordToggle === true ? ['data-password-toggle="true"'] : []),
      // Token list still fetching: busy signal + loading copy survive
      // into static markup instead of reading as an empty picker.
      ...(id === 'token-select' && props.loading === true
        ? ['aria-busy="true"', `data-loading-text="${escapeJsxAttr(str('loadingText') ?? '불러오는 중…')}"`]
        : []),
      ...(str('inputMode') ? [`inputmode="${escapeJsxAttr(str('inputMode')!)}"`] : []),
      ...(str('enterKeyHint') ? [`enterkeyhint="${escapeJsxAttr(str('enterKeyHint')!)}"`] : []),
      ...(typeof props.spellCheck === 'boolean' ? [`spellcheck="${props.spellCheck}"`] : []),
      ...(str('autoCapitalize') ? [`autocapitalize="${escapeJsxAttr(str('autoCapitalize')!)}"`] : []),
      ...(str('autoCorrect') ? [`autocorrect="${escapeJsxAttr(str('autoCorrect')!)}"`] : []),
      // Numeric bounds (date-picker min/max are date strings above).
      ...(['min', 'max', 'step'] as const)
        .filter((k) => typeof props[k] === 'number')
        .map((k) => `${k}="${props[k] as number}"`),
    ];
    // The saved value of an edit form is the native value attribute.
    const valueAttr = str('defaultValue') ? [`value="${escapeJsxAttr(str('defaultValue')!)}"`] : [];
    return wrapField([`${indent}<input ${[...attrs, `type="${escapeJsxAttr(type)}"`, ...controlAttrs(), ...extra, ...valueAttr].join(' ')} />`]);
  }
  if (id === 'textarea') {
    const extra = [
      ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : []),
      ...(typeof props.rows === 'number' ? [`rows="${props.rows}"`] : []),
      // No native auto-grow attribute: data-* carries the intent for
      // the wiring step, like data-clearable on input. maxRows alone
      // implies auto-resize in the component, so say so here too.
      ...(props.autoResize === true || typeof props.maxRows === 'number' ? ['data-auto-resize="true"'] : []),
      ...(typeof props.maxRows === 'number' ? [`data-max-rows="${props.maxRows}"`] : []),
      ...(props.clearable === true ? ['data-clearable="true"'] : []),
      ...(typeof props.maxLength === 'number' ? [`maxlength="${props.maxLength}"`] : []),
      ...(typeof props.minLength === 'number' ? [`minlength="${props.minLength}"`] : []),
      ...(str('inputMode') ? [`inputmode="${escapeJsxAttr(str('inputMode')!)}"`] : []),
      ...(str('enterKeyHint') ? [`enterkeyhint="${escapeJsxAttr(str('enterKeyHint')!)}"`] : []),
      ...(typeof props.spellCheck === 'boolean' ? [`spellcheck="${props.spellCheck}"`] : []),
      ...(str('autoCapitalize') ? [`autocapitalize="${escapeJsxAttr(str('autoCapitalize')!)}"`] : []),
      ...(str('autoCorrect') ? [`autocorrect="${escapeJsxAttr(str('autoCorrect')!)}"`] : []),
    ];
    return wrapField([`${indent}<textarea ${[...attrs, ...controlAttrs(), ...extra].join(' ')}>${escapeJsxText(str('defaultValue') ?? '')}</textarea>`]);
  }
  if (id === 'select' || id === 'combobox') {
    const opts = options();
    const busy = props.loading === true;
    const lines = [
      `${indent}<select ${[...attrs, ...controlAttrs(), ...(busy ? ['aria-busy="true"'] : []), ...(props.clearable === true ? ['data-clearable="true"'] : []), ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : [])].join(' ')}>`,
      ...(str('placeholder') ? [`${indent}  <option value="">${escapeJsxText(str('placeholder')!)}</option>`] : []),
      // Async states must survive into static markup: a loading select
      // says so (disabled placeholder option), an empty one shows its
      // emptyText instead of a blank dropdown.
      ...(busy
        ? [`${indent}  <option value="" disabled>${escapeJsxText(str('loadingText') ?? '불러오는 중…')}</option>`]
        : opts.length === 0 && str('emptyText')
          ? [`${indent}  <option value="" disabled>${escapeJsxText(str('emptyText')!)}</option>`]
          : []),
      ...opts.map((o) => `${indent}  <option value="${escapeJsxAttr(o.value)}"${o.disabled ? ' disabled' : ''}${str('defaultValue') === o.value ? ' selected' : ''}>${escapeJsxText(o.label)}</option>`),
      `${indent}</select>`,
    ];
    return wrapField(lines);
  }
  if (id === 'checkbox' || id === 'switch') {
    const role = id === 'switch' ? ' role="switch"' : '';
    // Static HTML cannot set the indeterminate DOM property; carry the
    // mixed state as aria-checked plus a data hook for behavior wiring.
    const mixed = id === 'checkbox' && props.indeterminate === true
      ? ' aria-checked="mixed" data-indeterminate="true"' : '';
    const checked = props.defaultChecked === true ? ' checked' : '';
    const lines = [
      `${indent}<input ${[...attrs, 'type="checkbox"', ...controlAttrs()].join(' ')}${role}${mixed}${checked} />`,
    ];
    // Checkbox/switch label sits beside the control; wrapField's label
    // element already associates via for/id.
    return wrapField(lines);
  }
  if (id === 'slider') {
    const extra = ['min', 'max', 'step']
      .filter((k) => typeof props[k] === 'number')
      .map((k) => `${k}="${props[k] as number}"`);
    const valueAttr = typeof props.defaultValue === 'number' ? [`value="${props.defaultValue}"`] : [];
    const sliderValue = props.showValue === true
      ? [`${indent}<output class="atom-slider-value">${typeof props.defaultValue === 'number' ? props.defaultValue : (typeof props.min === 'number' ? props.min : 0)}</output>`]
      : [];
    return wrapField([`${indent}<input ${[...attrs, 'type="range"', ...controlAttrs(), ...extra, ...valueAttr].join(' ')} />`, ...sliderValue]);
  }
  if (id === 'radio') {
    const name = str('name') ?? 'atom-radio';
    const lines = [
      `${indent}<fieldset ${attrs.join(' ')}${props.required === true ? ' aria-required="true"' : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...(label ? [`${indent}  <legend>${escapeJsxText(label)}</legend>`] : []),
      ...options().map((o, i) => `${indent}  <label><input type="radio" name="${escapeJsxAttr(name)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(o.value)}"${o.disabled || props.disabled === true ? ' disabled' : ''}${str('defaultValue') === o.value ? ' checked' : ''}${props.autoFocus === true && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''} /> ${escapeJsxText(o.label)}</label>`),
      `${indent}</fieldset>`,
    ];
    return lines;
  }
  // Button-based groups submit through a hidden input in React; carry
  // name (+ form association) into static markup the same way.
  const groupHiddenInput = str('name')
    ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(String(props.defaultValue ?? ''))}" />`]
    : [];
  if (id === 'toggle-group') {
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="group"${label ? ` aria-label="${escapeJsxAttr(label)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...groupHiddenInput,
      ...options().map((o, i) => `${indent}  <button type="button" aria-pressed="${str('defaultValue') === o.value ? 'true' : 'false'}" data-value="${escapeJsxAttr(o.value)}"${o.disabled || props.disabled === true ? ' disabled' : ''}${props.autoFocus === true && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''}>${escapeJsxText(o.label)}</button>`),
      `${indent}</div>`,
    ];
    return lines;
  }
  if (id === 'rating') {
    const max = typeof props.max === 'number' ? props.max : 5;
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="radiogroup"${label ? ` aria-label="${escapeJsxAttr(label)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}>`,
      ...groupHiddenInput,
      ...Array.from({ length: max }, (_, i) =>
        `${indent}  <button type="button" role="radio" aria-checked="${props.defaultValue === i + 1 ? 'true' : 'false'}" aria-label="${i + 1} / ${max}"${props.disabled === true ? ' disabled' : ''}${props.autoFocus === true && i === (typeof props.defaultValue === 'number' && props.defaultValue > 0 ? props.defaultValue - 1 : 0) ? ' autofocus' : ''}>★</button>`),
      `${indent}</div>`,
    ];
    return lines;
  }

  return null;
}
