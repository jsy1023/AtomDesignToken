// Regenerates the four manifest-derived docs in docs/ in one pass:
// component-examples, component-token-usage, template-gallery and
// token-cleanup. Each renderer already existed, but nothing invoked
// them together, so a manifest contentHash change (e.g. a CSS paint
// fix) left all four stale and four sync tests failed at once with no
// single command to repair them. Wired into `generate:dist` (and so
// `build:lib`) so the docs refresh whenever the distribution does.
// Run directly: npm run generate:docs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectResolvedTokenValues,
  type AtomManifest,
} from '../lib/services/atomManifest';
import { renderComponentExamplesMarkdown } from '../lib/services/componentExamples';
import { renderComponentTokenUsageMarkdown } from '../lib/services/componentTokenUsage';
import { renderTemplateGallery } from '../lib/services/templateGallery';
import {
  buildTokenCleanupReport,
  collectTokenCleanupSources,
  renderTokenCleanupMarkdown,
} from '../lib/services/tokenCleanup';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const docs: Array<{ relPath: string; content: string }> = [
  {
    relPath: 'docs/component-examples.md',
    content: renderComponentExamplesMarkdown(manifest),
  },
  {
    relPath: 'docs/component-token-usage.md',
    content: renderComponentTokenUsageMarkdown(
      manifest,
      collectResolvedTokenValues(ROOT),
    ),
  },
  {
    relPath: 'docs/template-gallery.md',
    content: renderTemplateGallery(manifest),
  },
  {
    relPath: 'docs/token-cleanup.md',
    content: renderTokenCleanupMarkdown(
      buildTokenCleanupReport(manifest, collectTokenCleanupSources(ROOT)),
    ),
  },
];

let changed = 0;
for (const doc of docs) {
  const full = path.join(ROOT, doc.relPath);
  const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : null;
  if (current === doc.content) continue;
  fs.writeFileSync(full, doc.content, 'utf-8');
  changed += 1;
  console.log(`generate-docs: wrote ${doc.relPath}`);
}
console.log(
  changed === 0
    ? 'generate-docs: all 4 generated docs already in sync'
    : `generate-docs: ${changed} of 4 generated docs updated`,
);
