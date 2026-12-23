// Token documents arrive from the studio, theme JSON import, AI submit,
// and cloned projects, so every string interpolated into a stylesheet is
// untrusted. A value like `#fff; } body { display: none } /*` used to
// compile "successfully" into arbitrary CSS in the consumer project.
// Reject anything that can break out of its declaration instead of
// emitting it. Shared by the token compiler (save path) and the studio
// CSS export (copy path) so both refuse the same values.

export interface CssSafetyContext {
  /** Where the offending string came from, named in the error. */
  source?: string;
  /** What did not happen because of the rejection, e.g. "compiled". */
  action?: string;
}

const CSS_VARIABLE_NAME = /^--[A-Za-z0-9_-]+$/;
const CSS_IDENT = /^[A-Za-z0-9_-]+$/;

function where(ctx?: CssSafetyContext): string {
  return ctx?.source ?? 'tokens/tokens.json';
}

function nothing(ctx?: CssSafetyContext): string {
  return `nothing was ${ctx?.action ?? 'compiled'}`;
}

export function assertSafeCssValue(
  value: string,
  context: string,
  ctx?: CssSafetyContext
): void {
  const fail = (why: string): never => {
    throw new Error(
      `Unsafe CSS token value for ${context}: ${why}. Fix the token value in ${where(ctx)}; ${nothing(ctx)}.`
    );
  };
  if (/[;{}<>\\]/.test(value) || value.includes('/*') || value.includes('*/')) {
    fail('contains a character that ends the declaration (; { } < > or a comment)');
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
    fail('contains control characters');
  }
  if (/url\s*\(|expression\s*\(|javascript\s*:|@import/i.test(value)) {
    fail('url()/expression()/@import are not allowed in token values');
  }
  let depth = 0;
  let quote = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth < 0) fail('unbalanced parentheses');
    }
  }
  if (depth !== 0) fail('unbalanced parentheses');
  if (quote) fail('unterminated quote');
}

export function assertCssVariableName(
  variable: string,
  ctx?: CssSafetyContext
): void {
  if (!CSS_VARIABLE_NAME.test(variable)) {
    throw new Error(
      `Unsafe CSS variable name ${JSON.stringify(variable)} in ${where(ctx)}: expected a --custom-property name; ${nothing(ctx)}.`
    );
  }
}

export function assertCssIdent(
  id: string,
  context: string,
  pattern: RegExp = CSS_IDENT,
  ctx?: CssSafetyContext
): void {
  if (!pattern.test(id)) {
    throw new Error(
      `Unsafe ${context} ${JSON.stringify(id)} in ${where(ctx)}: expected letters, digits, - or _; ${nothing(ctx)}.`
    );
  }
}

export function assertSafeCdnUrl(url: string, ctx?: CssSafetyContext): void {
  if (!/^https?:\/\/[^\s"'()<>\\]+$/.test(url)) {
    throw new Error(
      `Unsafe font cdnUrl ${JSON.stringify(url)} in ${where(ctx)}: expected an http(s) URL without quotes or parentheses; ${nothing(ctx)}.`
    );
  }
}

/** Text interpolated inside a CSS comment must not close the comment. */
export function assertSafeCssCommentText(
  text: string,
  context: string,
  ctx?: CssSafetyContext
): void {
  if (
    text.includes('*/') ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)
  ) {
    throw new Error(
      `Unsafe ${context} ${JSON.stringify(text)} in ${where(ctx)}: names in CSS comments must not contain */ or control characters; ${nothing(ctx)}.`
    );
  }
}
