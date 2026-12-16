import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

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

describe('studio e2e smoke', () => {
  it('serves manifest, templates, and validates a plan end to end', async () => {
    const base = await startStudio();

    const manifestRes = await fetch(`${base}/api/studio/manifest`);
    expect(manifestRes.status).toBe(200);
    const manifestData = await manifestRes.json();
    expect(manifestData.manifest.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(manifestData.manifest.components.length).toBeGreaterThanOrEqual(36);
    expect(manifestData.drift.ok).toBe(true);

    const templatesRes = await fetch(`${base}/api/studio/templates`);
    expect(templatesRes.status).toBe(200);
    const templatesData = await templatesRes.json();
    const ids = templatesData.templates.map((t: { id: string }) => t.id);
    expect(ids).toContain('dashboard');
    expect(ids).toContain('mobile-list');
    expect(templatesData.examplePlan).toBeTruthy();

    const validateRes = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ request: templatesData.examplePlan }),
    });
    expect(validateRes.status).toBe(200);
    const validateData = await validateRes.json();
    expect(validateData.report.ok).toBe(true);

    const badRes = await fetch(`${base}/api/studio/plan/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ request: { component: 'fancy-hero', style: { color: '#ff0000' } } }),
    });
    const badData = await badRes.json();
    expect(badData.report.ok).toBe(false);
    expect(badData.report.errors.length).toBeGreaterThan(0);

    const homeRes = await fetch(`${base}/`);
    expect(homeRes.status).toBe(200);
    expect(await homeRes.text()).toContain('AtomSystem');
  });
});
