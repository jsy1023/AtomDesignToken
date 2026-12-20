// Component CSS token attribution.
//
// Manifest tokenRefs used to come only from registry variant
// tokenBindings, so core semantic tokens consumed by the shared base
// CSS classes (bg/text/border surfaces) were bound to no component:
// token audit/cleanup reported them as merely "source-used", and
// tokenValueHash could not see their value changes. This module
// attributes the tokens a component actually renders with:
//
// - var(--atom-*) references written directly in the component source
// - var(--atom-*) references in CSS rules for the atom-* classes the
//   component source names statically
// - dynamic variant classes (`atom-btn-${variant}`): every CSS class
//   sharing that prefix is a class the component can render, so its
//   tokens are attributed too. Variant tokenBindings alone missed
//   hover-only tokens (e.g. --atom-color-info-hover), which made the
//   token audit report them unused and blinded tokenValueHash.
//
// Only registered token ids are attributed; component-local variables
// (e.g. --atom-btn-py) are not tokens and stay out.

/** Map of CSS class name -> token ids referenced by its rules. */
export function parseCssClassTokenRefs(cssText: string): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const text = cssText.replace(/\/\*[\s\S]*?\*\//g, '');

  const visit = (chunk: string) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open === -1) return;
      const selector = chunk.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < chunk.length && depth > 0) {
        if (chunk[j] === '{') depth += 1;
        else if (chunk[j] === '}') depth -= 1;
        j += 1;
      }
      const body = chunk.slice(open + 1, j - 1);
      if (selector.startsWith('@')) {
        // @media/@supports wrap real rules; @keyframes bodies hold no
        // class selectors, so recursing is harmless there too.
        visit(body);
      } else if (selector) {
        const classes = [...selector.matchAll(/\.(-?[_a-zA-Z][_a-zA-Z0-9-]*)/g)].map((m) => m[1]);
        const refs = [...body.matchAll(/var\(\s*(--atom-[a-z0-9-]+)/g)].map((m) => m[1]);
        if (classes.length > 0 && refs.length > 0) {
          for (const cls of classes) {
            const set = map.get(cls) ?? new Set<string>();
            for (const ref of refs) set.add(ref);
            map.set(cls, set);
          }
        }
      }
      i = j;
    }
  };

  visit(text);
  return map;
}

/** Registered tokens a component source renders with, via direct
 *  var() references and its statically named atom-* classes. */
export function componentSourceTokenRefs(
  sourceText: string,
  classTokenRefs: Map<string, Set<string>>,
  knownTokenIds: ReadonlySet<string>
): string[] {
  const refs = new Set<string>();
  for (const match of sourceText.matchAll(/var\(\s*(--atom-[a-z0-9-]+)/g)) {
    if (knownTokenIds.has(match[1])) refs.add(match[1]);
  }
  for (const match of sourceText.matchAll(/atom-[a-z0-9]+(?:-[a-z0-9]+)*/g)) {
    const classRefs = classTokenRefs.get(match[0]);
    if (!classRefs) continue;
    for (const ref of classRefs) {
      if (knownTokenIds.has(ref)) refs.add(ref);
    }
  }
  // Dynamic class prefixes: `atom-btn-${variant}`, `atom-card--${type}`.
  // The trailing dash is part of the prefix, so atom-btn- never matches
  // atom-button--* and atom-badge- never leaks into Button.
  const prefixes = new Set<string>();
  for (const match of sourceText.matchAll(/(atom-[a-z0-9]+(?:-[a-z0-9]+)*-+)\$\{/g)) {
    prefixes.add(match[1]);
  }
  if (prefixes.size > 0) {
    for (const [cls, classRefs] of classTokenRefs) {
      for (const prefix of prefixes) {
        if (!cls.startsWith(prefix)) continue;
        for (const ref of classRefs) {
          if (knownTokenIds.has(ref)) refs.add(ref);
        }
        break;
      }
    }
  }
  return [...refs];
}
