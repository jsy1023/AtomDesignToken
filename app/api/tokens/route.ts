import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '@/src/tokenCompiler';
import {
  emptiedTokenSectionsMessage,
  findEmptiedTokenSections,
  isUnifiedTokensDocument,
} from '@/lib/tokens';
import { blockedDestinations } from '@/lib/services/destinationShape';
import { loadProjectRegistry } from '@/lib/services/studioRegistryServer';
import { ATOM_MANIFEST_REL_PATH, writeAtomManifest } from '@/lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from '@/lib/services/aiInstructions';
import { decodeAuthoredText, parseJsonStrict } from '../../../packages/figma-plugin/src/strictJson';
import {
  findSemanticPresetDivergence,
  semanticPresetDivergenceMessage,
} from '@/lib/services/tokenReferenceAudit';

export async function GET() {
  const cwd = process.cwd();
  const tokensJsonPath = path.join(cwd, 'tokens', 'tokens.json');

  if (!fs.existsSync(tokensJsonPath)) {
    return NextResponse.json({ error: 'tokens/tokens.json not found' }, { status: 404 });
  }

  try {
    const rawData = decodeAuthoredText(fs.readFileSync(tokensJsonPath));
    if (!rawData || !rawData.trim()) {
      return NextResponse.json({ tokens: {} });
    }
    const tokens = parseJsonStrict(rawData);
    return NextResponse.json({ tokens }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to read tokens.json: ' + error.message }, { status: 500 });
  }
}

const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Atom-Client',
  };
  if (origin && LOCAL_ORIGIN_RE.test(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

export async function OPTIONS(req: NextRequest) {
  // Preflight for the POST write below: same origin policy. Origin
  // "null" (Figma plugin, but also any sandboxed iframe on any site)
  // may read tokens through the studio server; it must not write them.
  const origin = req.headers.get('origin');
  if (origin && !LOCAL_ORIGIN_RE.test(origin)) {
    return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  }
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export async function POST(req: NextRequest) {
  // Security Guard: Restrict file modification to local development environments & local origins only
  const host = req.headers.get('host') || '';
  const origin = req.headers.get('origin');
  const secFetchSite = req.headers.get('sec-fetch-site');
  // Exact host match: a rebinding name like localhost.evil.example
  // starts with "localhost" but is not this dev server.
  const isLocalHost =
    /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) &&
    process.env.NODE_ENV !== 'production';
  // No Origin "null" here: that is the Figma plugin's read identity and
  // equally any sandboxed iframe; this POST rewrites the SSOT and CSS
  // (including caller-supplied customCss), so writes need a localhost
  // origin, exactly like the studio server's write endpoints.
  const isAllowedOrigin = !origin
    ? secFetchSite !== 'cross-site'
    : LOCAL_ORIGIN_RE.test(origin);

  if (!isLocalHost || !isAllowedOrigin) {
    return NextResponse.json({
      error: 'Forbidden: Studio token modification is only available in local development environments (npx atomsystem studio).',
    }, { status: 403 });
  }

  const cwd = process.cwd();
  const tokensJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  try {
    const rawText = await req.text();
    if (!rawText || !rawText.trim()) {
      return NextResponse.json({ error: 'Empty payload' }, { status: 400 });
    }
    // Duplicated keys would silently keep only the last tokens document
    // (or css) and write that one; refuse like the studio write bodies.
    let body: any;
    try {
      body = parseJsonStrict(rawText);
    } catch (error: any) {
      return NextResponse.json({
        error: `Invalid JSON payload: ${error.message}. tokens/tokens.json was not changed.`,
      }, { status: 400 });
    }
    const newTokens: unknown = body?.tokens;

    // Validate + compile BEFORE writing (same contract as the local
    // studio POST /api/tokens): an array or shape-wrong payload used to
    // wipe tokens/tokens.json behind a success response, and a compile
    // or CSS-write failure was swallowed while the response still
    // claimed a recompile.
    if (!isUnifiedTokensDocument(newTokens)) {
      return NextResponse.json({
        error: 'Invalid tokens document: expected the unified tokens shape (palette.color/spacing/radius, theme.semantic/presets, components). tokens/tokens.json was not changed.',
      }, { status: 400 });
    }
    // Shape alone passes a stale/partial document whose sections failed
    // to load (all `{}`); saving it would erase the palette, presets,
    // and registered components behind success.
    if (fs.existsSync(tokensJsonPath)) {
      let existing: unknown = null;
      try {
        existing = parseJsonStrict(fs.readFileSync(tokensJsonPath));
      } catch (error: any) {
        // A duplicated-key SSOT cannot ground the emptied-section guard
        // (last-wins would hide sections); refuse and preserve it.
        if (String(error?.message).includes('중복된 JSON 키')) {
          return NextResponse.json({
            error: `Existing tokens/tokens.json is ambiguous: ${error.message}. It was not changed.`,
          }, { status: 400 });
        }
        existing = null;
      }
      if (isUnifiedTokensDocument(existing)) {
        const emptied = findEmptiedTokenSections(existing, newTokens);
        if (emptied.length > 0) {
          return NextResponse.json({
            error: emptiedTokenSectionsMessage(emptied),
          }, { status: 400 });
        }
      }
    }
    // Same divergence contract as the local studio POST /api/tokens:
    // a semantic edit the active preset overrides must not save
    // behind a success response while the preset value keeps painting.
    const divergence = findSemanticPresetDivergence(newTokens);
    if (divergence.length > 0) {
      return NextResponse.json({
        error: `${semanticPresetDivergenceMessage(divergence)} tokens/tokens.json was not changed.`,
      }, { status: 400 });
    }
    const compiledCss = compileTokensToCss(newTokens);
    const customCss = typeof body.css === 'string' ? body.css : '';
    const combinedCss = customCss ? `${customCss}\n\n${compiledCss}` : compiledCss;

    // Check destination shapes before the first write so a directory at
    // css/atom-ui.css cannot leave the SSOT changed behind an error.
    const blocked = blockedDestinations(cwd, [
      'tokens/tokens.json',
      'css/tokens.css',
      'css/atom-ui.css',
      ATOM_MANIFEST_REL_PATH,
      ...Object.values(AI_INSTRUCTION_TARGETS),
    ]);
    if (blocked.length > 0) {
      return NextResponse.json({
        error: `Cannot save tokens: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.`,
      }, { status: 400 });
    }

    // Read existing css/atom-ui.css to preserve semantic UI classes
    let fullCss = combinedCss;
    if (fs.existsSync(cssPath)) {
      const existingCss = decodeAuthoredText(fs.readFileSync(cssPath));
      const splitIndex = existingCss.indexOf('/* === Universal Component Classes === */');
      if (splitIndex !== -1) {
        fullCss = combinedCss + '\n' + existingCss.slice(splitIndex);
      }
    }

    fs.mkdirSync(path.dirname(tokensJsonPath), { recursive: true });
    fs.mkdirSync(path.dirname(cssPath), { recursive: true });
    fs.writeFileSync(tokensJsonPath, `${JSON.stringify(newTokens, null, 2)}\n`, 'utf-8');
    fs.writeFileSync(path.join(cwd, 'css', 'tokens.css'), `${compiledCss.trimEnd()}\n`, 'utf-8');
    fs.writeFileSync(cssPath, fullCss, 'utf-8');

    // Same sync contract as the local studio save paths: a token value
    // change moves the manifest contentHash, so manifest + generated AI
    // instruction blocks must be refreshed in the same save — otherwise
    // this route reports success while css/tokens.css, atom.manifest.json
    // and AGENTS.md keep describing the old tokens.
    const { registry, specErrors } = loadProjectRegistry(cwd);
    const manifestResult = writeAtomManifest(cwd, registry);
    const instructions = refreshAiInstructions(
      manifestResult.manifest,
      (file) => {
        try { return decodeAuthoredText(fs.readFileSync(path.join(cwd, file))); } catch { return null; }
      },
      (file, content) => fs.writeFileSync(path.join(cwd, file), content, 'utf-8')
    );

    return NextResponse.json({
      success: true,
      message: 'Successfully updated tokens/tokens.json and recompiled css/atom-ui.css',
      filesWritten: [
        'tokens/tokens.json',
        'css/tokens.css',
        'css/atom-ui.css',
        manifestResult.relPath,
        ...instructions.filter((s) => s.updated).map((s) => s.file),
      ],
      templateErrors: manifestResult.templateErrors,
      specErrors,
      instructions,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to save tokens: ' + error.message }, { status: 500 });
  }
}
