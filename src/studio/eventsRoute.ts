import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type http from 'http';
import { ATOM_MANIFEST_REL_PATH } from '../../lib/services/atomManifest';

/**
 * External SSOT change detection for the local studio.
 *
 * A designer editing in the studio shares tokens/tokens.json,
 * atom.manifest.json and templates/ with the CLI, MCP agents and the
 * Figma plugin. When one of those rewrites a file on disk, the studio
 * must say so instead of letting the next studio save silently clobber
 * the external edit (or the external edit silently invalidate what is
 * on screen). This module watches those paths and streams
 * `ssot-changed` events over SSE; the UI shows a banner and the user
 * chooses reload vs keep editing. Nothing is ever auto-overwritten.
 *
 * Writes the studio itself makes (its own POST endpoints) must not
 * echo back as "external" changes: the server calls
 * `refreshBaseline()` after every studio write response, which
 * re-snapshots file hashes before the debounce window fires.
 */

export interface SsotChangedEvent {
  files: string[];
  at: string;
}

export interface ExternalChangeWatcher {
  /** Re-snapshot current file contents as the known-good baseline. */
  refreshBaseline: () => void;
  /** Subscribe to external changes. Returns an unsubscribe function. */
  subscribe: (listener: (event: SsotChangedEvent) => void) => () => void;
  close: () => void;
}

export const SSOT_WATCH_DEBOUNCE_MS = 250;

function hashFile(absPath: string): string {
  try {
    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) {
      const entries = fs
        .readdirSync(absPath, { recursive: true })
        .map(String)
        .sort();
      const hash = crypto.createHash('sha256');
      for (const entry of entries) {
        const child = path.join(absPath, entry);
        try {
          if (fs.statSync(child).isFile()) {
            hash.update(entry);
            hash.update(fs.readFileSync(child));
          }
        } catch {
          hash.update(`${entry}:unreadable`);
        }
      }
      return hash.digest('hex');
    }
    return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
  } catch {
    return 'missing';
  }
}

export function createExternalChangeWatcher(options: {
  cwd: string;
  /** Relative paths to watch (files or directories). */
  targets: string[];
  debounceMs?: number;
}): ExternalChangeWatcher {
  const { cwd, targets } = options;
  const debounceMs = options.debounceMs ?? SSOT_WATCH_DEBOUNCE_MS;
  const listeners = new Set<(event: SsotChangedEvent) => void>();
  const baseline = new Map<string, string>();
  const watchers: fs.FSWatcher[] = [];
  let timer: NodeJS.Timeout | null = null;
  let closed = false;

  const snapshot = () => {
    for (const target of targets) {
      baseline.set(target, hashFile(path.join(cwd, target)));
    }
  };
  snapshot();

  const flush = () => {
    timer = null;
    if (closed) return;
    const changed: string[] = [];
    for (const target of targets) {
      const current = hashFile(path.join(cwd, target));
      if (current !== baseline.get(target)) {
        changed.push(target);
        baseline.set(target, current);
      }
    }
    if (changed.length === 0) return;
    const event: SsotChangedEvent = { files: changed, at: new Date().toISOString() };
    for (const listener of listeners) {
      try {
        listener(event);
      } catch {
        // A dead SSE client must not break the watcher for others.
      }
    }
  };

  const schedule = () => {
    if (closed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, debounceMs);
    timer.unref?.();
  };

  for (const target of targets) {
    const abs = path.join(cwd, target);
    // Watch the target itself when it exists (recursive for
    // templates/), and always watch the parent directory so file
    // creation/deletion/replacement (atomic rename saves) is seen.
    try {
      const stat = fs.statSync(abs);
      watchers.push(fs.watch(abs, { recursive: stat.isDirectory() }, schedule));
    } catch {
      // Target does not exist yet; the parent watch below covers it.
    }
    const parent = path.dirname(abs);
    const base = path.basename(abs);
    try {
      fs.mkdirSync(parent, { recursive: true });
      watchers.push(
        fs.watch(parent, (_eventType, filename) => {
          if (!filename || filename.toString() === base) schedule();
        })
      );
    } catch {
      // Parent cannot be watched (permissions); other targets still work.
    }
  }
  for (const watcher of watchers) {
    watcher.on('error', () => undefined);
  }

  return {
    refreshBaseline: snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    close() {
      closed = true;
      if (timer) clearTimeout(timer);
      for (const watcher of watchers) watcher.close();
      listeners.clear();
    },
  };
}

export function ssotWatchTargets(tokensRelPath: string): string[] {
  return [...new Set([tokensRelPath, ATOM_MANIFEST_REL_PATH, 'templates'])];
}

/**
 * GET /api/studio/events — SSE stream of external SSOT changes.
 * Read-only; the studioServer security layer (loopback Host, CORS,
 * Origin:null read allowance) has already run before this is called.
 */
export function handleStudioEventsRoute(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  watcher: ExternalChangeWatcher
): boolean {
  if (url.pathname !== '/api/studio/events' || req.method !== 'GET') return false;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(': connected\n\n');

  const unsubscribe = watcher.subscribe((event) => {
    res.write(`event: ssot-changed\ndata: ${JSON.stringify(event)}\n\n`);
  });
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);
  heartbeat.unref?.();

  const cleanup = () => {
    clearInterval(heartbeat);
    unsubscribe();
  };
  req.on('close', cleanup);
  res.on('close', cleanup);
  return true;
}
