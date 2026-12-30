import http from 'http';

// Studio HTTP security + request/response helpers (1219 Task 5 split from studioServer.ts).
// Local-only policy: CORS/origin checks and JSON responses live here; route handlers stay in studioServer.ts.

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10MB guard
const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

/** GET endpoints reachable with Origin "null": the Figma plugin pulls
 * (manifest, registry, tokens) plus /studio.css, the studio's own
 * public stylesheet that the sandboxed live-preview document (opaque
 * origin, so its subresources send Origin "null") links to. Every other
 * read — bundled component source (preview-frame), the judgment log,
 * gateway status, templates — is studio-UI-only: Origin "null" is also
 * any sandboxed iframe on any website, so allowing all GETs let such a
 * page read project source and logs while the designer merely had the
 * studio running. Plan validation (POST, writes nothing) stays allowed
 * for the plugin. */
const FIGMA_NULL_GET_PATHS = new Set([
  '/api/studio/manifest',
  '/api/studio/registry',
  '/api/tokens',
  '/studio.css',
]);

export function isFigmaNullAllowedRequest(method: string | undefined, pathname: string): boolean {
  if (pathname === '/api/studio/plan/validate') return method === 'POST' || method === 'OPTIONS';
  // Project fonts referenced by CSS inside the sandboxed preview
  // (opaque origin): font files are public static assets, served with
  // Access-Control-Allow-Origin: * by the font route.
  if (pathname.startsWith('/fonts/')) return method === 'GET' || method === 'OPTIONS';
  return (method === 'GET' || method === 'OPTIONS') && FIGMA_NULL_GET_PATHS.has(pathname);
}

export function isAllowedOrigin(origin: string | undefined, allowFigmaNull = false): boolean {
  if (!origin) return true; // Same-origin non-CORS or local CLI/Node request
  if (LOCAL_ORIGIN_RE.test(origin)) return true;
  if (allowFigmaNull && origin === 'null') return true;
  return false;
}

export function applyCorsHeaders(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  allowFigmaNull = false
): boolean {
  const origin = req.headers.origin;
  const secFetchSite = req.headers['sec-fetch-site'];

  if (origin) {
    if (!isAllowedOrigin(origin, allowFigmaNull)) {
      return false;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (secFetchSite === 'cross-site') {
    return false;
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Atom-Client');
  return true;
}

export function readRequestBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let bytes = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      bytes += buffer.length;
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(buffer);
    });
    // Decode once at the end: per-chunk string concatenation corrupts
    // multibyte characters split across chunk boundaries.
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

export function sendJson(res: http.ServerResponse, statusCode: number, data: unknown) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}
