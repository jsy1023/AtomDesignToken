import type { AddressInfo } from 'net';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

const servers: ReturnType<typeof startLocalTokenStudio>[] = [];

async function startStudio(cwd: string): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd });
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

function tempProject(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-feedback-'));
}

async function postFeedback(base: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${base}/api/studio/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('studio feedback API (1219 Task 3)', () => {
  it('GET reports an empty log honestly without creating it', async () => {
    const dir = tempProject();
    const base = await startStudio(dir);
    const res = await fetch(`${base}/api/studio/feedback`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.exists).toBe(false);
    expect(data.judgments).toEqual([]);
    expect(data.report.total).toBe(0);
    expect(fs.existsSync(path.join(dir, '.atomsystem', 'judgments.json'))).toBe(false);
  });

  it('GET rejects a malformed threshold instead of silently defaulting', async () => {
    const dir = tempProject();
    const base = await startStudio(dir);
    for (const bad of ['abc', '0', '-1', '1.5', '']) {
      const res = await fetch(`${base}/api/studio/feedback?threshold=${bad}`);
      expect(res.status, `threshold=${bad}`).toBe(400);
      expect((await res.json()).success).toBe(false);
    }
    const ok = await fetch(`${base}/api/studio/feedback?threshold=2`);
    expect(ok.status).toBe(200);
  });

  it('POST appends approve/reject judgments and GET aggregates them', async () => {
    const dir = tempProject();
    const base = await startStudio(dir);

    const approve = await postFeedback(base, {
      subject: 'dashboard plan',
      decision: 'approve',
      components: ['card', 'badge'],
    });
    expect(approve.status).toBe(200);
    const approveData = await approve.json();
    expect(approveData.success).toBe(true);
    expect(approveData.total).toBe(1);
    expect(approveData.judgment.recordedAt).toBeTruthy();
    expect(approveData.report.approved).toBe(1);

    const reject = await postFeedback(base, {
      subject: 'settings plan',
      decision: 'reject',
      reasons: ['spacing'],
      components: ['input'],
      note: 'too dense',
    });
    expect(reject.status).toBe(200);
    expect((await reject.json()).total).toBe(2);

    const logOnDisk = JSON.parse(
      fs.readFileSync(path.join(dir, '.atomsystem', 'judgments.json'), 'utf-8'),
    );
    expect(logOnDisk).toHaveLength(2);

    const res = await fetch(`${base}/api/studio/feedback?threshold=1`);
    const data = await res.json();
    expect(data.exists).toBe(true);
    expect(data.judgments).toHaveLength(2);
    expect(data.report).toMatchObject({ total: 2, approved: 1, rejected: 1 });
    expect(data.report.rejectionReasons).toContainEqual({ reason: 'spacing', count: 1 });
    expect(Array.isArray(data.lines)).toBe(true);
  });

  it('POST rejects invalid judgments without writing', async () => {
    const dir = tempProject();
    const base = await startStudio(dir);
    const res = await postFeedback(base, { subject: 'x', decision: 'maybe' });
    expect(res.status).toBe(400);
    expect((await res.json()).success).toBe(false);
    expect(fs.existsSync(path.join(dir, '.atomsystem', 'judgments.json'))).toBe(false);
  });

  it('POST requires a localhost origin like every file-writing endpoint', async () => {
    const dir = tempProject();
    const base = await startStudio(dir);
    const res = await postFeedback(
      base,
      { subject: 'x', decision: 'approve' },
      { Origin: 'null' },
    );
    expect(res.status).toBe(403);
    expect(fs.existsSync(path.join(dir, '.atomsystem', 'judgments.json'))).toBe(false);
  });

  it('never overwrites a corrupted judgment log', async () => {
    const dir = tempProject();
    fs.mkdirSync(path.join(dir, '.atomsystem'), { recursive: true });
    const logPath = path.join(dir, '.atomsystem', 'judgments.json');
    fs.writeFileSync(logPath, 'not json{', 'utf-8');
    const base = await startStudio(dir);

    const get = await fetch(`${base}/api/studio/feedback`);
    const getData = await get.json();
    expect(getData.exists).toBe(true);
    expect(getData.errors.length).toBeGreaterThan(0);

    const res = await postFeedback(base, { subject: 'x', decision: 'approve' });
    expect(res.status).toBe(400);
    expect(fs.readFileSync(logPath, 'utf-8')).toBe('not json{');
  });
});
