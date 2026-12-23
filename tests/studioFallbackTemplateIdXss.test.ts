import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { getStudioHtml } from '../src/studio/studioHtml';

// Pattern audit (studio fallback template id): template ids come from
// hand-edited templates/*.template.json with no format restriction, and
// the fallback studio shell interpolated the id into an inline onclick
// JS string literal after HTML-escaping. esc() turns ' into &#39;, but
// the browser decodes entities in the attribute value before compiling
// the handler, so an id like x');alert(1);// broke out of the string
// and ran in the studio origin (which can call the write APIs) when the
// designer clicked "plan으로 불러오기" in a cloned project.
describe('studio fallback template id handling', () => {
  it('a quote-bearing template id reaches the manifest verbatim', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-tpl-xss-'));
    try {
      fs.mkdirSync(path.join(cwd, 'templates'), { recursive: true });
      const payload = "x');alert(1);//";
      fs.writeFileSync(
        path.join(cwd, 'templates', 'evil.template.json'),
        JSON.stringify({ id: payload, root: { component: 'container', children: [] } }),
      );
      const { registry } = loadProjectRegistry(cwd);
      const { manifest } = buildAtomManifest(cwd, registry);
      expect(manifest.templates.map((t) => t.id)).toContain(payload);
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('fallback shell never interpolates the template id into inline handler code', () => {
    const html = getStudioHtml();
    expect(html).not.toContain("onclick=\"loadTemplatePlan('");
    expect(html).not.toContain('onclick="loadTemplatePlan(\\\'');
    // The id travels as a data attribute value (entity-decoded back to
    // the plain string, never compiled) and clicks bind via listener.
    expect(html).toContain('data-load-template="');
    expect(html).toContain("querySelectorAll('[data-load-template]')");
    expect(html).toContain("getAttribute('data-load-template')");
  });
});
