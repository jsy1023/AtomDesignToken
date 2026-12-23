import { describe, expect, it } from 'vitest';
import { exportStudioToCSS } from '../lib/services/studioEngine';
import {
  INITIAL_PALETTE_VARIABLES,
  INITIAL_SEMANTIC_STATUS_TOKENS,
  INITIAL_STUDIO_COMPONENTS,
} from '../lib/data/studioData';

// The save path recompiles tokens.json through the validating token
// compiler, but the Code Export workspace shows exportStudioToCSS output
// as css/atom-ui.css for copying. A cloned project's tokens must not be
// able to smuggle arbitrary rules into that copyable CSS when the same
// values would be refused on save.
describe('studio CSS export safety', () => {
  it('exports the registered defaults unchanged', () => {
    const css = exportStudioToCSS(
      INITIAL_PALETTE_VARIABLES,
      INITIAL_STUDIO_COMPONENTS,
      INITIAL_SEMANTIC_STATUS_TOKENS
    );
    expect(css).toContain(':root {');
    expect(css).toContain('--atom-palette-blue-600');
  });

  it('rejects a palette value that breaks out of its declaration', () => {
    const palette = INITIAL_PALETTE_VARIABLES.map((p, i) =>
      i === 0 ? { ...p, value: '#fff; } body { display: none } /*' } : p
    );
    expect(() =>
      exportStudioToCSS(palette, INITIAL_STUDIO_COMPONENTS, INITIAL_SEMANTIC_STATUS_TOKENS)
    ).toThrow(/Unsafe/);
  });

  it('rejects a cdnUrl that breaks out of the @import string', () => {
    const palette = INITIAL_PALETTE_VARIABLES.map((p, i) =>
      i === 0 ? { ...p, cdnUrl: 'https://example.com/x.css"); } body { display: none } /*' } : p
    );
    expect(() =>
      exportStudioToCSS(palette, INITIAL_STUDIO_COMPONENTS, INITIAL_SEMANTIC_STATUS_TOKENS)
    ).toThrow(/Unsafe/);
  });

  it('rejects a token name that closes its comment', () => {
    const palette = INITIAL_PALETTE_VARIABLES.map((p, i) =>
      i === 0 ? { ...p, name: 'x */ } body { display: none } /*' } : p
    );
    expect(() =>
      exportStudioToCSS(palette, INITIAL_STUDIO_COMPONENTS, INITIAL_SEMANTIC_STATUS_TOKENS)
    ).toThrow(/Unsafe/);
  });

  it('rejects a component binding that is not a token variable', () => {
    const components = INITIAL_STUDIO_COMPONENTS.map((comp, i) =>
      i === 0
        ? {
            ...comp,
            variables: comp.variables.map((v, j) =>
              j === 0
                ? {
                    ...v,
                    tokenBindings: {
                      ...v.tokenBindings,
                      background: '--x); } body { display: none } /*',
                    },
                  }
                : v
            ),
          }
        : comp
    );
    expect(() =>
      exportStudioToCSS(INITIAL_PALETTE_VARIABLES, components, INITIAL_SEMANTIC_STATUS_TOKENS)
    ).toThrow(/Unsafe/);
  });
});
