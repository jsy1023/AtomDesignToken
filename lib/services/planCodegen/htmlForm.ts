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
import { escapeJsxAttr, escapeJsxText, planDefaultLabel } from './shared';
import { nextGeneratedId, splitLabels, type HtmlNodeContext } from './htmlShared';

export function renderHtmlFormControl(c: HtmlNodeContext): string[] | null {
  const { node, depth, ctx, indent, id, props, text, childNodes, attrs, str, label, helperText, error, fieldId, messageId, describedBy, controlAttrs, wrapField, options } = c;
  // attrs[0] is the class attribute. Several React controls put the
  // shipped class on a wrapper (atom-slider flex row, atom-select /
  // atom-combobox relative box, atom-date-picker column) and style the
  // control itself with a second class; static markup must carry that
  // control class on the native element or it renders unstyled.
  const withClass = (cls: string): string[] => {
    const out = [...attrs];
    out[0] = out[0].replace(/"$/, ` ${cls}"`);
    return out;
  };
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
        ? ['aria-busy="true"', `data-loading-text="${escapeJsxAttr(str('loadingText') ?? planDefaultLabel(str('locale'), 'loading'))}"`]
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
    // atom-date-picker is the React column wrapper (the input carries
    // atom-date-picker-input) and atom-token-select has no shipped
    // rule, so both native inputs need their control class. The
    // token-select input also carries atom-token-select-trigger: the
    // shipped variant/type paint keys off that compound class, and
    // without it variant="primary" / type="filled" never match.
    const controlClass = id === 'date-picker' ? withClass('atom-date-picker-input')
      : id === 'token-select' ? withClass('atom-input atom-token-select-trigger')
      : attrs;
    // Token choices in static markup: a native datalist the input
    // points at, so the picker offers the plan's tokens without JS
    // instead of dropping them (React emits the TokenOption array).
    const tokenOptions = id === 'token-select' ? options() : [];
    const datalistId = tokenOptions.length > 0
      ? fieldId ? `${fieldId}-options` : nextGeneratedId(ctx, 'atom-token-options')
      : null;
    const listAttr = datalistId ? [`list="${escapeJsxAttr(datalistId)}"`] : [];
    const datalistLines = datalistId ? [
      `${indent}<datalist id="${escapeJsxAttr(datalistId)}">`,
      ...tokenOptions.map((o) => `${indent}  <option value="${escapeJsxAttr(o.value)}" label="${escapeJsxAttr(o.label)}"></option>`),
      `${indent}</datalist>`,
    ] : [];
    return wrapField([`${indent}<input ${[...controlClass, `type="${escapeJsxAttr(type)}"`, ...controlAttrs(), ...extra, ...valueAttr, ...listAttr].join(' ')} />`, ...datalistLines]);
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
      // atom-select/atom-combobox are the React relative wrappers; the
      // native <select> fallback needs atom-native-select for its
      // border, padding, and surface.
      `${indent}<select ${[...withClass('atom-native-select'), ...controlAttrs(), ...(busy ? ['aria-busy="true"'] : []), ...(props.clearable === true ? ['data-clearable="true"'] : []), ...(str('autoComplete') ? [`autocomplete="${escapeJsxAttr(str('autoComplete')!)}"`] : [])].join(' ')}>`,
      ...(str('placeholder') ? [`${indent}  <option value="">${escapeJsxText(str('placeholder')!)}</option>`] : []),
      // Async states must survive into static markup: a loading select
      // says so (disabled placeholder option), an empty one shows its
      // emptyText instead of a blank dropdown.
      ...(busy
        ? [`${indent}  <option value="" disabled>${escapeJsxText(str('loadingText') ?? planDefaultLabel(str('locale'), 'loading'))}</option>`]
        : opts.length === 0 && str('emptyText')
          ? [`${indent}  <option value="" disabled>${escapeJsxText(str('emptyText')!)}</option>`]
          : []),
      ...opts.map((o) => `${indent}  <option value="${escapeJsxAttr(o.value)}"${o.disabled ? ' disabled' : ''}${str('defaultValue') === o.value ? ' selected' : ''}>${escapeJsxText(o.label)}</option>`),
      `${indent}</select>`,
    ];
    return wrapField(lines);
  }
  if (id === 'checkbox' || id === 'switch') {
    const checked = props.defaultChecked === true ? ' checked' : '';
    if (id === 'switch') {
      // React Switch is a track button with a thumb span; a bare
      // native checkbox showed its own box with no thumb and no
      // checked fill. Mirror track+thumb: forms.css strips the native
      // box and the :checked sibling rules move the thumb, so the
      // static switch still toggles visually without JS.
      const state = props.defaultChecked === true ? 'checked' : 'unchecked';
      const lines = [
        `${indent}<span class="atom-switch-wrap"><input ${[...withClass(`atom-switch-${state}`), 'type="checkbox"', ...controlAttrs()].join(' ')} role="switch"${checked} /><span class="atom-switch-thumb atom-switch-thumb-${state}" aria-hidden="true"></span></span>`,
      ];
      return wrapField(lines);
    }
    // Static HTML cannot set the indeterminate DOM property; carry the
    // mixed state as aria-checked plus a data hook for behavior wiring.
    const mixed = props.indeterminate === true
      ? ' aria-checked="mixed" data-indeterminate="true"' : '';
    const lines = [
      // Mirror React Checkbox (wrap + input + check): without the
      // check element a checked box was a plain filled square.
      `${indent}<span class="atom-checkbox-wrap"><input ${[...attrs, 'type="checkbox"', ...controlAttrs()].join(' ')}${mixed}${checked} /><span class="atom-checkbox-check" aria-hidden="true">✓</span></span>`,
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
      ? [`${indent}  <output class="atom-slider-value">${typeof props.defaultValue === 'number' ? props.defaultValue : (typeof props.min === 'number' ? props.min : 0)}</output>`]
      : [];
    // atom-slider is the React flex row; the range input itself is
    // atom-slider-input (track/thumb styling), and the value output
    // only gets its margin as a child of the row.
    const inputAttrs = [...attrs];
    inputAttrs[0] = inputAttrs[0].replace('atom-slider', 'atom-slider-input');
    return wrapField([
      `${indent}<div class="atom-slider">`,
      `${indent}  <input ${[...inputAttrs, 'type="range"', ...controlAttrs(), ...extra, ...valueAttr].join(' ')} />`,
      ...sliderValue,
      `${indent}</div>`,
    ]);
  }
  if (id === 'radio') {
    const name = str('name') ?? 'atom-radio';
    // Inner classes mirror React RadioGroup (group/label/text/title);
    // bare label/input rendered native dots in a row, and the fieldset
    // root must not carry atom-radio — that is the circle input style.
    const rootAttrs = [...attrs];
    rootAttrs[0] = rootAttrs[0].replace('atom-radio', 'atom-radio-group');
    const groupDisabled = props.disabled === true;
    // Group message/aria wiring mirrors React RadioGroup: the error
    // text, invalid marking, describedby merge, and the group name
    // must survive into static markup, not just single controls.
    const groupMessage = (error || helperText) && messageId
      ? [`${indent}  <p class="${error ? 'atom-field-error' : 'atom-field-help'}" id="${escapeJsxAttr(messageId)}">${escapeJsxText((error ?? helperText)!)}</p>`]
      : [];
    const lines = [
      `${indent}<fieldset ${rootAttrs.join(' ')}${str('aria-label') ? ` aria-label="${escapeJsxAttr(str('aria-label')!)}"` : ''}${props.required === true ? ' aria-required="true"' : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}${error ? ' aria-invalid="true"' : ''}${describedBy ? ` aria-describedby="${escapeJsxAttr(describedBy)}"` : ''}>`,
      ...(label ? [`${indent}  <legend class="atom-field-label">${escapeJsxText(label)}</legend>`] : []),
      ...options().map((o, i) => {
        const optionDisabled = groupDisabled || o.disabled;
        return `${indent}  <label class="atom-radio-label${optionDisabled ? ' atom-radio-label-disabled' : ''}"><input class="atom-radio" type="radio" name="${escapeJsxAttr(name)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(o.value)}"${props.required === true ? ' required' : ''}${optionDisabled ? ' disabled' : ''}${str('defaultValue') === o.value ? ' checked' : ''}${props.autoFocus === true && !groupDisabled && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''} /><span class="atom-radio-text"><span class="atom-radio-title">${escapeJsxText(o.label)}</span></span></label>`;
      }),
      ...groupMessage,
      `${indent}</fieldset>`,
    ];
    return lines;
  }
  // Button-based groups submit through a hidden input in React; carry
  // name (+ form association) into static markup the same way.
  const groupHiddenInput = str('name')
    ? [`${indent}  <input type="hidden" name="${escapeJsxAttr(str('name')!)}"${str('form') ? ` form="${escapeJsxAttr(str('form')!)}"` : ''} value="${escapeJsxAttr(String(props.defaultValue ?? ''))}" />`]
    : [];
  // Same group-message contract as radio: error/helper text with
  // aria-invalid/describedby/required on the group root (React
  // ToggleGroup/Rating), instead of dropping the message.
  const buttonGroupMessage = (error || helperText) && messageId
    ? [`${indent}<p class="${error ? 'atom-field-error' : 'atom-field-help'}" id="${escapeJsxAttr(messageId)}">${escapeJsxText((error ?? helperText)!)}</p>`]
    : [];
  const buttonGroupAria = `${props.required === true ? ' aria-required="true"' : ''}${error ? ' aria-invalid="true"' : ''}${describedBy ? ` aria-describedby="${escapeJsxAttr(describedBy)}"` : ''}`;
  if (id === 'toggle-group') {
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="group"${(str('aria-label') ?? label) ? ` aria-label="${escapeJsxAttr((str('aria-label') ?? label)!)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}${buttonGroupAria}>`,
      ...groupHiddenInput,
      // Inner classes mirror React ToggleGroup (item/active); bare
      // buttons rendered as plain browser buttons inside the segment bar.
      ...options().map((o, i) => `${indent}  <button type="button" class="atom-toggle-group-item${str('defaultValue') === o.value ? ' atom-toggle-group-active' : ''}" aria-pressed="${str('defaultValue') === o.value ? 'true' : 'false'}" data-value="${escapeJsxAttr(o.value)}"${props.disabled === true || o.disabled ? ' disabled' : ''}${props.autoFocus === true && props.disabled !== true && i === options().findIndex((x) => !x.disabled) ? ' autofocus' : ''}>${escapeJsxText(o.label)}</button>`),
      `${indent}</div>`,
      ...buttonGroupMessage,
    ];
    return lines;
  }
  if (id === 'rating') {
    const max = typeof props.max === 'number' ? props.max : 5;
    const lines = [
      `${indent}<div ${attrs.join(' ')} role="radiogroup"${(str('aria-label') ?? label) ? ` aria-label="${escapeJsxAttr((str('aria-label') ?? label)!)}"` : ''}${props.readOnly === true ? ' aria-readonly="true"' : ''}${buttonGroupAria}>`,
      ...groupHiddenInput,
      // Inner classes mirror React Rating (star/filled); bare buttons
      // rendered as plain text stars with no filled state.
      ...Array.from({ length: max }, (_, i) =>
        `${indent}  <button type="button" class="atom-rating-star${typeof props.defaultValue === 'number' && i < props.defaultValue ? ' atom-rating-filled' : ''}" role="radio" aria-checked="${props.defaultValue === i + 1 ? 'true' : 'false'}" aria-label="${i + 1} / ${max}"${props.disabled === true ? ' disabled' : ''}${props.autoFocus === true && props.disabled !== true && i === (typeof props.defaultValue === 'number' && props.defaultValue > 0 ? props.defaultValue - 1 : 0) ? ' autofocus' : ''}>★</button>`),
      `${indent}</div>`,
      // React Rating shows the label + score beside the stars; the
      // label was only an aria-label in static markup.
      ...(label ? [`${indent}<span class="atom-rating-label">${escapeJsxText(label)}${props.required === true ? ' <span aria-hidden="true">*</span>' : ''} ${typeof props.defaultValue === 'number' ? props.defaultValue : 0}/${max}</span>`] : []),
      ...buttonGroupMessage,
    ];
    return lines;
  }

  return null;
}
