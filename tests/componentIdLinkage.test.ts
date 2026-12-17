import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';

// Screen readers announce a tab by its panel and a panel by its tab only
// when id / aria-controls / aria-labelledby link them. Without the linkage
// the tablist is a row of buttons and the panel is an unnamed region.
describe('Tabs trigger/panel id linkage', () => {
  const html = renderToString(
    React.createElement(
      Tabs,
      { defaultValue: 'profile' },
      React.createElement(
        TabsList,
        { 'aria-label': '설정' },
        React.createElement(TabsTrigger, { value: 'profile' }, '프로필'),
        React.createElement(TabsTrigger, { value: 'billing' }, '결제'),
      ),
      React.createElement(TabsContent, { value: 'profile' }, '프로필 내용'),
      React.createElement(TabsContent, { value: 'billing' }, '결제 내용'),
    ),
  );

  it('trigger controls its panel and the panel is labelled by the trigger', () => {
    const triggerId = html.match(/role="tab"[^>]*\bid="([^"]+)"/)?.[1]
      ?? html.match(/\bid="([^"]+)"[^>]*role="tab"/)?.[1];
    const controls = html.match(/aria-controls="([^"]+)"/)?.[1];
    const panelId = html.match(/role="tabpanel"[^>]*\bid="([^"]+)"/)?.[1]
      ?? html.match(/\bid="([^"]+)"[^>]*role="tabpanel"/)?.[1];
    const labelledBy = html.match(/role="tabpanel"[^>]*aria-labelledby="([^"]+)"/)?.[1]
      ?? html.match(/aria-labelledby="([^"]+)"[^>]*role="tabpanel"/)?.[1];
    expect(triggerId).toBeTruthy();
    expect(controls).toBeTruthy();
    expect(panelId).toBe(controls);
    expect(labelledBy).toBe(triggerId);
  });

  it('two Tabs groups on one page do not share ids', () => {
    const group = () =>
      React.createElement(
        Tabs,
        { defaultValue: 'a' },
        React.createElement(TabsList, null, React.createElement(TabsTrigger, { value: 'a' }, 'A')),
        React.createElement(TabsContent, { value: 'a' }, '내용'),
      );
    const both = renderToString(React.createElement(React.Fragment, null, group(), group()));
    const ids = [...both.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('user-supplied id and aria overrides win over the generated linkage', () => {
    const custom = renderToString(
      React.createElement(
        Tabs,
        { defaultValue: 'a' },
        React.createElement(
          TabsList,
          null,
          React.createElement(
            TabsTrigger,
            { value: 'a', id: 'my-tab', 'aria-controls': 'my-panel' },
            'A',
          ),
        ),
        React.createElement(
          TabsContent,
          { value: 'a', id: 'my-panel', 'aria-labelledby': 'my-tab' },
          '내용',
        ),
      ),
    );
    expect(custom).toContain('id="my-tab"');
    expect(custom).toContain('aria-controls="my-panel"');
    expect(custom).toContain('id="my-panel"');
    expect(custom).toContain('aria-labelledby="my-tab"');
  });
});

// `id || React.useId()` skips the hook whenever an id prop is present, so a
// field that gains or loses its id between renders changes the hook count
// and React throws "Rendered fewer hooks than expected", unmounting the form.
describe('no conditional hook calls in components', () => {
  it('no component calls a hook behind ||, &&, or a ternary', () => {
    const dir = path.join(process.cwd(), 'components/ui');
    const offenders: string[] = [];
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
      const src = fs.readFileSync(path.join(dir, file), 'utf-8');
      src.split('\n').forEach((line, i) => {
        if (/(\|\||&&|\?|:)\s*(React\.)?use(State|Effect|Id|Memo|Callback|Ref|Context|LayoutEffect)\(/.test(line)) {
          offenders.push(`${file}:${i + 1}: ${line.trim()}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});
