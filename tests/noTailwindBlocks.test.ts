import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const BLOCKS_DIR = path.join(REPO, 'components/blocks');

/** Class tokens from every className attribute in a source file, including
 * string literals inside template/ternary expressions. */
function classTokens(src: string): string[] {
  const tokens: string[] = [];
  const pushLiteral = (literal: string) => {
    for (const token of literal.split(/\s+/)) {
      if (token) tokens.push(token);
    }
  };
  const collectLiterals = (rawExpr: string) => {
    // Comparison operands (viewport !== 'desktop') are not class names.
    const expr = rawExpr
      .replace(/('[^']*'|"[^"]*")\s*(===|!==|==|!=)/g, "'' $2")
      .replace(/(===|!==|==|!=)\s*('[^']*'|"[^"]*")/g, "$1 ''");
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (ch === "'" || ch === '"') {
        const end = expr.indexOf(ch, i + 1);
        if (end === -1) break;
        pushLiteral(expr.slice(i + 1, end));
        i = end + 1;
      } else if (ch === '`') {
        // Template literal: keep the static parts, recurse into ${...}
        // so ternary class strings inside are collected too.
        let j = i + 1;
        let staticPart = '';
        while (j < expr.length && expr[j] !== '`') {
          if (expr[j] === '$' && expr[j + 1] === '{') {
            pushLiteral(staticPart);
            staticPart = '';
            let depth = 1;
            let k = j + 2;
            while (k < expr.length && depth > 0) {
              if (expr[k] === '{') depth += 1;
              else if (expr[k] === '}') depth -= 1;
              k += 1;
            }
            collectLiterals(expr.slice(j + 2, k - 1));
            j = k;
          } else {
            staticPart += expr[j];
            j += 1;
          }
        }
        pushLiteral(staticPart);
        i = j + 1;
      } else {
        i += 1;
      }
    }
  };

  for (const match of src.matchAll(/className=/g)) {
    const start = (match.index ?? 0) + match[0].length;
    if (src[start] === '"') {
      const end = src.indexOf('"', start + 1);
      if (end !== -1) pushLiteral(src.slice(start + 1, end));
    } else if (src[start] === '{') {
      let depth = 0;
      let i = start;
      while (i < src.length) {
        if (src[i] === '{') depth += 1;
        else if (src[i] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
        i += 1;
      }
      collectLiterals(src.slice(start + 1, i));
    }
  }
  return tokens;
}

function tailwindTokens(file: string): string[] {
  const src = fs.readFileSync(path.join(BLOCKS_DIR, file), 'utf-8');
  return classTokens(src).filter((token) => !token.startsWith('atom-'));
}

describe('no-tailwind blocks (1219 Task 1)', () => {
  it('consumer blocks (*Block.tsx) use atom-* classes only', () => {
    const offenders: Record<string, string[]> = {};
    for (const file of fs.readdirSync(BLOCKS_DIR)) {
      if (!file.endsWith('Block.tsx')) continue;
      const bad = tailwindTokens(file);
      if (bad.length > 0) offenders[file] = [...new Set(bad)];
    }
    expect(offenders).toEqual({});
  });

  it('every file in components/blocks/ stays Tailwind-free (Task 1 complete)', () => {
    // Consumer blocks plus the viewer files (BlocksSidebar, BlockViewerCard,
    // BlockDetailPageContent) are all converted; no debt remains.
    const offenders: Record<string, string[]> = {};
    for (const file of fs.readdirSync(BLOCKS_DIR)) {
      if (!file.endsWith('.tsx')) continue;
      const bad = tailwindTokens(file);
      if (bad.length > 0) offenders[file] = [...new Set(bad)];
    }
    expect(offenders).toEqual({});
  });
});
