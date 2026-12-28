import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioPersistenceClient } from '../lib/services/studioStore';

// A rejected studio save used to surface only "HTTP error! status: 400":
// the server's reason (blocked path, emptied token sections, malformed
// SSOT) was parsed away, so the designer could not tell what to fix.
// Callers also treated the save as done regardless: onboarding exited
// and brand settings showed "saved" even when nothing was written.

const payload = {
  registry: {} as never,
  tokensJson: '{}',
  cssString: '',
};

function stubFetch(status: number, body: unknown, raw = false) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      raw
        ? new Response(String(body), { status })
        : new Response(JSON.stringify(body), {
            status,
            headers: { 'Content-Type': 'application/json' },
          })
    )
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('studio save failure surfacing', () => {
  it('throws the server error reason, not just the status code', async () => {
    stubFetch(400, {
      success: false,
      error: 'Cannot save tokens: tokens/tokens.json is a directory. Nothing was written.',
    });
    await expect(StudioPersistenceClient.saveProject(payload)).rejects.toThrow(
      'tokens/tokens.json is a directory'
    );
  });

  it('joins an errors array when there is no single error', async () => {
    stubFetch(400, { success: false, errors: ['bad palette', 'bad radius'] });
    await expect(StudioPersistenceClient.saveProject(payload)).rejects.toThrow(
      'bad palette'
    );
    await expect(StudioPersistenceClient.saveProject(payload)).rejects.toThrow(
      'bad radius'
    );
  });

  it('does not treat HTTP 200 with success:false as a saved project', async () => {
    stubFetch(200, { success: false, error: 'registry rejected' });
    await expect(StudioPersistenceClient.saveProject(payload)).rejects.toThrow(
      'registry rejected'
    );
  });

  it('falls back to the status code for a non-JSON failure body', async () => {
    stubFetch(500, 'boom', true);
    await expect(StudioPersistenceClient.saveProject(payload)).rejects.toThrow('500');
  });

  it('still resolves with the server payload on success', async () => {
    stubFetch(200, { success: true, filesWritten: ['tokens/tokens.json'] });
    await expect(StudioPersistenceClient.saveProject(payload)).resolves.toMatchObject({
      success: true,
      filesWritten: ['tokens/tokens.json'],
    });
  });

  it('onboarding exits only when the save actually succeeded', () => {
    const source = readFileSync(
      path.join(process.cwd(), 'components/studio/context/StudioContext.tsx'),
      'utf8'
    );
    expect(source).toMatch(
      /const completeOnboarding = async[\s\S]*?if \(await handleSaveToProject\(brandOverride\)\) \{\s*exitOnboarding\(\);/
    );
  });

  it('brand settings shows saved only when the save actually succeeded', () => {
    const source = readFileSync(
      path.join(process.cwd(), 'components/studio/StudioBrandSettings.tsx'),
      'utf8'
    );
    expect(source).not.toMatch(/await handleSaveToProject\(nextBrand\);\s*\n\s*setSaveSuccess\(true\)/);
    expect(source).not.toMatch(/await handleSaveToProject\(defaultBrand\);\s*\n\s*setSaveSuccess\(true\)/);
    expect(source).toContain('if (await handleSaveToProject(nextBrand))');
    expect(source).toContain('if (await handleSaveToProject(defaultBrand))');
  });
});
