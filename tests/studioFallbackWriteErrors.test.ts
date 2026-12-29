import vm from 'vm';
import { describe, expect, it } from 'vitest';
import { getStudioHtml } from '../src/studio/studioHtml';

// Pattern audit (studio fallback write errors): in the fallback studio
// shell, syncRegistry/saveRegistry only handled data.success — a server
// failure (success:false) or a network error produced no toast at all,
// so the designer could not tell the SSOT save/sync never happened.
// saveQuickTokens/recordJudgment/validatePlan showed server errors but
// let fetch rejections escape as unhandled promise rejections, again
// with no feedback. Every explicit write/validate action must surface
// its failure.
function extract(name: string): string {
  const match = getStudioHtml().match(
    new RegExp(`async function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n    \\}`)
  );
  expect(match, name).not.toBeNull();
  return match![0];
}

function run(name: string, context: Record<string, any>) {
  vm.createContext(context);
  return vm.runInContext(`${extract(name)}\n${name}()`, context);
}

const failingFetch = async () => ({
  json: async () => ({ success: false, error: '디스크 쓰기 실패' }),
});
const throwingFetch = async () => {
  throw new Error('연결 끊김');
};

describe('studio fallback write error feedback', () => {
  it.each([
    ['syncRegistry', failingFetch],
    ['syncRegistry', throwingFetch],
    ['saveRegistry', failingFetch],
    ['saveRegistry', throwingFetch],
    ['saveQuickTokens', throwingFetch],
  ])('%s surfaces failure via toast', async (name, fetchImpl) => {
    const toasts: string[] = [];
    const context: Record<string, any> = {
      registryState: { components: [] },
      tokenUsageState: {},
      renderComponentList: () => {},
      renderComponentDetail: () => {},
      showToast: (msg: string) => toasts.push(msg),
      document: {
        getElementById: () => ({ value: '#ff0000', textContent: '' }),
      },
      fetch: fetchImpl,
    };
    await run(name, context);
    expect(toasts.join(' ')).toContain('❌');
  });

  it.each([failingFetch, throwingFetch])(
    'recordJudgment surfaces failure in its status line',
    async (fetchImpl) => {
      const els: Record<string, any> = {
        'judgment-subject': { value: 'example-plan' },
        'judgment-status': { textContent: '' },
        'judgment-reasons': { value: '' },
        'judgment-note': { value: '' },
        'plan-json': { value: '{}' },
      };
      const context: Record<string, any> = {
        lastPlanErrorCodes: [],
        collectPlanComponents: () => new Set(),
        renderJudgmentSummary: () => {},
        document: { getElementById: (id: string) => els[id] },
        fetch: fetchImpl,
      };
      vm.createContext(context);
      await vm.runInContext(
        `${extract('recordJudgment')}\nrecordJudgment('approved')`,
        context
      );
      expect(els['judgment-status'].textContent).toContain('❌');
    }
  );

  // Residual of the specError regeneration-report audit: POST
  // /api/studio/sync returns specErrors/templateErrors and
  // /api/studio/save returns templateErrors, but the fallback shell
  // toasted plain success, so a designer syncing a broken component
  // was told the scan/CSS recompile completed cleanly while the
  // regenerated manifest/AI guides list it as usable.
  it('syncRegistry warns instead of plain success when specErrors exist', async () => {
    const toasts: string[] = [];
    const context: Record<string, any> = {
      registryState: { components: [] },
      tokenUsageState: {},
      renderComponentList: () => {},
      renderComponentDetail: () => {},
      showToast: (msg: string) => toasts.push(msg),
      document: { getElementById: () => ({ textContent: '' }) },
      fetch: async () => ({
        json: async () => ({
          success: true,
          componentCount: 1,
          registry: { components: [{}] },
          specErrors: [{ file: 'components/ui/Broken.tsx', errors: ['syntax error'] }],
          templateErrors: [],
        }),
      }),
    };
    await run('syncRegistry', context);
    expect(toasts.join(' ')).toContain('Broken.tsx');
    expect(toasts.join(' ')).not.toContain('✓');
  });

  it('saveRegistry warns instead of plain success when templateErrors exist', async () => {
    const toasts: string[] = [];
    const context: Record<string, any> = {
      registryState: { components: [] },
      tokenUsageState: {},
      renderComponentDetail: () => {},
      showToast: (msg: string) => toasts.push(msg),
      document: { getElementById: () => ({ textContent: '' }) },
      fetch: async () => ({
        json: async () => ({
          success: true,
          templateErrors: ['mobile-list: unknown component broken'],
        }),
      }),
    };
    await run('saveRegistry', context);
    expect(toasts.join(' ')).toContain('mobile-list');
    expect(toasts.join(' ')).not.toContain('✓');
  });

  it('validatePlan surfaces a network failure in its status line', async () => {
    const els: Record<string, any> = {
      'plan-json': { value: '{}' },
      'plan-status': { textContent: '' },
      'plan-report': { textContent: '' },
    };
    const context: Record<string, any> = {
      lastPlanErrorCodes: [],
      document: { getElementById: (id: string) => els[id] },
      fetch: throwingFetch,
    };
    await run('validatePlan', context);
    expect(els['plan-status'].textContent).toContain('❌');
  });
});
