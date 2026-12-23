import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { getStudioHtml } from '../src/studio/studioHtml';
import { EXAMPLE_COMPOSITION_PLAN } from '../packages/figma-plugin/src/compositionPlan';

const servers: ReturnType<typeof startLocalTokenStudio>[] = [];

async function startStudio(): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd: process.cwd() });
  servers.push(studio);
  await new Promise<void>((resolve) => {
    if (studio.listening) resolve();
    else studio.once('listening', () => resolve());
  });
  const addr = studio.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop();
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

describe('studio templates & composition plan linkage', () => {
  it('lists manifest templates and the example plan', async () => {
    const base = await startStudio();
    const res = await fetch(`${base}/api/studio/templates`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    const ids = data.templates.map((t: { id: string }) => t.id);
    expect(ids).toContain('dashboard');
    expect(ids).toContain('mobile-list');
    expect(data.examplePlan).toEqual(EXAMPLE_COMPOSITION_PLAN);
    expect(data.manifestContentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('validates a good plan and rejects raw values with structured errors', async () => {
    const base = await startStudio();
    const good = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: JSON.stringify(EXAMPLE_COMPOSITION_PLAN) }),
    });
    const goodData = await good.json();
    expect(goodData.success).toBe(true);
    expect(goodData.report.ok).toBe(true);
    expect(goodData.plan).not.toBeNull();

    const bad = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request: { component: 'fancy-hero', props: { style: { color: '#ff0000' } } },
      }),
    });
    const badData = await bad.json();
    expect(badData.success).toBe(true);
    expect(badData.report.ok).toBe(false);
    expect(badData.plan).toBeNull();
    expect(badData.report.errors.length).toBeGreaterThan(0);
    expect(badData.report.errors[0]).toHaveProperty('path');
    expect(badData.report.errors[0]).toHaveProperty('code');
  });

  it('rejects malformed plan JSON and missing payloads', async () => {
    const base = await startStudio();
    const malformed = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: '{not json' }),
    });
    expect(malformed.status).toBe(400);

    const missing = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(missing.status).toBe(400);
  });

  it('serves the templates tab in studio HTML', async () => {
    const base = await startStudio();
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    // Fallback shell asserted directly (dist SPA shell replaces it
    // after build:lib; the suite must not depend on build artifacts).
    const html = getStudioHtml();
    expect(html).toContain('tab-templates');
    expect(html).toContain('Composition Plan 검증');
    expect(html).toContain('/api/studio/plan/validate');
  });
});

describe('studio plan tab template load UX', () => {
  it('serves load-template buttons and handler in studio HTML', async () => {
    const base = await startStudio();
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    const html = getStudioHtml();
    expect(html).toContain('loadTemplatePlan');
    expect(html).toContain('plan으로 불러오기');
    expect(html).toContain('불러와서 검증');
    expect(html).toContain('templatePlansState');
  });
  it('template plan from API validates as a composition plan', async () => {
    const base = await startStudio();
    const data = await (await fetch(`${base}/api/studio/templates`)).json();
    const tpl = data.templates.find((t: { id: string }) => t.id === 'dashboard');
    expect(tpl.plan).toBeTruthy();
    const res = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: JSON.stringify(tpl.plan) }),
    });
    const out = await res.json();
    expect(out.report.ok).toBe(true);
  });
});
