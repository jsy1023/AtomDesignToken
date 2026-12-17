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
}

export const PLAN_OPTIONS_EXAMPLE = 'ko:한국어, ja:일본어';

export function parsePlanOptions(
  value: unknown,
): { options: PlanOption[]; error: null } | { options: null; error: string } {
  if (typeof value !== 'string' || !value.trim()) {
    return { options: null, error: `options must be a non-empty string like "${PLAN_OPTIONS_EXAMPLE}"` };
  }
  const options: PlanOption[] = [];
  const seen = new Set<string>();
  for (const segment of value.split(',')) {
    const trimmed = segment.trim();
    if (!trimmed) {
      return { options: null, error: `options has an empty entry in "${value}"; write "${PLAN_OPTIONS_EXAMPLE}"` };
    }
    const colon = trimmed.indexOf(':');
    const optionValue = (colon === -1 ? trimmed : trimmed.slice(0, colon)).trim();
    const label = (colon === -1 ? trimmed : trimmed.slice(colon + 1)).trim();
    if (!optionValue || !label) {
      return { options: null, error: `option "${trimmed}" needs both a value and a label, like "ko:한국어"` };
    }
    if (seen.has(optionValue)) {
      return { options: null, error: `options repeats value "${optionValue}"; each choice needs a distinct value` };
    }
    seen.add(optionValue);
    options.push({ value: optionValue, label });
  }
  return { options, error: null };
}
