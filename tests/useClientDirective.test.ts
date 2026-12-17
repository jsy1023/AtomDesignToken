import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// `atomsystem add <name>` copies components/ui/*.tsx into the user's project.
// In a Next.js App Router project a file that uses client-only hooks but has
// no 'use client' directive breaks the moment a Server Component imports it
// ("useState only works in Client Components"), even though it worked on the
// homepage where everything already sits under a client boundary.
const CLIENT_ONLY = /\b(useState|useEffect|useLayoutEffect|useRef|useContext|useReducer|useTransition|createContext)\b/;

const uiDir = path.join(process.cwd(), 'components/ui');
const files = fs.readdirSync(uiDir).filter((f) => f.endsWith('.tsx'));

describe("'use client' directive", () => {
  it('every component using client-only hooks declares it', () => {
    const missing = files.filter((f) => {
      const src = fs.readFileSync(path.join(uiDir, f), 'utf-8');
      return CLIENT_ONLY.test(src) && !src.startsWith("'use client';");
    });
    expect(missing).toEqual([]);
  });

  it('purely presentational components stay server-renderable', () => {
    // No directive = usable directly from a Server Component; do not blanket
    // -add 'use client' to files that need no client boundary.
    for (const f of ['Badge.tsx', 'Card.tsx', 'Progress.tsx', 'Skeleton.tsx', 'Table.tsx']) {
      const src = fs.readFileSync(path.join(uiDir, f), 'utf-8');
      expect(src.startsWith("'use client';"), f).toBe(false);
      expect(CLIENT_ONLY.test(src), f).toBe(false);
    }
  });
});
