import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// 1219 Task 5: giant core files stay split. studioServer.ts keeps the
// server bootstrap, security guard, and write endpoints; read-only GET
// routes live in src/studio/readRoutes.ts and the analyze/tokenize/
// import endpoints in src/studio/analyzeRoutes.ts.
describe('studio server module split (1219 Task 5)', () => {
  const root = process.cwd();
  const lineCount = (rel: string) =>
    fs.readFileSync(path.join(root, rel), 'utf8').split('\n').length;

  it('keeps studioServer and its extracted modules at or under 500 lines', () => {
    expect(lineCount('src/studioServer.ts')).toBeLessThanOrEqual(500);
    expect(lineCount('src/studio/readRoutes.ts')).toBeLessThanOrEqual(500);
    expect(lineCount('src/studio/security.ts')).toBeLessThanOrEqual(500);
    expect(lineCount('src/studio/analyzeRoutes.ts')).toBeLessThanOrEqual(500);
    expect(lineCount('src/studio/installRoute.ts')).toBeLessThanOrEqual(500);
  });

  it('dispatches read routes before the write endpoints', () => {
    const server = fs.readFileSync(path.join(root, 'src/studioServer.ts'), 'utf8');
    const dispatch = server.indexOf('handleStudioReadRoutes(req, res, url');
    const firstWrite = server.indexOf(
      "url.pathname === '/api/studio/plan/validate' && req.method === 'POST'"
    );
    expect(dispatch).toBeGreaterThan(-1);
    expect(firstWrite).toBeGreaterThan(dispatch);
  });
});
