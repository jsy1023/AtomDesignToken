import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Media } from '../components/ui/Media';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Homepage noslop brief 1220 Task 2 (second slice): no Media/Figure
// primitive existed, so a homepage plan could not express a framed
// product screenshot with a caption at all — authors fell back to raw
// <figure>/<img> with hardcoded aspect/border classes, exactly the
// off-system markup the plan exists to stop.
describe('Media/Figure primitive', () => {
  it('registers media in the manifest with its content props', () => {
    const media = manifest.components.find((c) => c.id === 'media');
    expect(media, 'media registered').toBeTruthy();
    expect(media?.props).toEqual(
      expect.arrayContaining(['src', 'alt', 'caption', 'aspect', 'bordered']),
    );
  });

  it('renders figure+figcaption when a caption is given', () => {
    const html = renderToStaticMarkup(
      React.createElement(Media, {
        src: '/shots/dashboard.png',
        alt: '대시보드 화면',
        caption: '실시간 대시보드',
        aspect: '16/9',
        bordered: true,
      }),
    );
    expect(html).toMatch(/<figure[^>]*class="[^"]*atom-media-figure/);
    expect(html).toContain('atom-media-aspect-16-9');
    expect(html).toContain('atom-media-bordered');
    expect(html).toMatch(/<img[^>]*class="[^"]*atom-media-img"[^>]*src="\/shots\/dashboard\.png"[^>]*alt="대시보드 화면"/);
    expect(html).toMatch(/<figcaption[^>]*class="[^"]*atom-media-caption"[^>]*>실시간 대시보드<\/figcaption>/);
  });

  it('renders a plain frame without caption; empty alt stays decorative', () => {
    const html = renderToStaticMarkup(
      React.createElement(Media, { src: '/shots/hero.png', alt: '', aspect: '4/3' }),
    );
    expect(html).toMatch(/<div[^>]*class="[^"]*atom-media /);
    expect(html).toContain('atom-media-aspect-4-3');
    expect(html).not.toContain('<figure');
    expect(html).not.toContain('figcaption');
    expect(html).toMatch(/<img[^>]*alt=""/);
    const auto = renderToStaticMarkup(
      React.createElement(Media, { src: '/shots/hero.png', alt: '히어로', aspect: 'auto' }),
    );
    expect(auto).toContain('atom-media-aspect-auto');
  });

  it('plan media validates and generates React/HTML/Vue figure markup', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'hero',
        root: {
          component: 'container',
          children: [
            {
              component: 'media',
              props: {
                src: '/shots/dashboard.png',
                alt: '대시보드 화면',
                caption: '실시간 대시보드',
                aspect: '21/9',
                bordered: true,
              },
            },
            {
              component: 'media',
              props: { src: '/shots/deco.png', alt: '', aspect: '1/1' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Media');
    expect(react).toContain('src="/shots/dashboard.png"');
    expect(react).toContain('alt="대시보드 화면"');
    expect(react).toContain('caption="실시간 대시보드"');
    expect(react).toContain('aspect="21/9"');
    expect(react).toContain('bordered');

    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<figure[^>]*class="[^"]*atom-media-figure/);
    expect(html).toMatch(/<div[^>]*class="[^"]*atom-media[^"]*atom-media-aspect-21-9[^"]*atom-media-bordered/);
    expect(html).toMatch(/<img[^>]*class="[^"]*atom-media-img"[^>]*src="\/shots\/dashboard\.png"[^>]*alt="대시보드 화면"/);
    expect(html).toMatch(/<figcaption[^>]*class="[^"]*atom-media-caption"[^>]*>실시간 대시보드<\/figcaption>/);
    // Caption-less media is a frame div, decorative alt stays empty.
    expect(html).toMatch(/<div[^>]*class="[^"]*atom-media-aspect-1-1/);
    expect(html).toMatch(/<img[^>]*src="\/shots\/deco\.png"[^>]*alt=""/);

    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('atom-media-aspect-21-9');
    expect(vue).toContain('<figcaption');
  });

  it('plan rejects unknown aspect, missing alt with src, non-boolean bordered', () => {
    const bad = (node: unknown) =>
      validateCompositionRequest(
        { id: 'bad', root: { component: 'container', children: [node] } },
        manifest,
      ).report;
    expect(bad({ component: 'media', props: { src: '/a.png', alt: 'a', aspect: '3/2' } }).ok).toBe(false);
    // src without alt: screen readers would read the file name.
    const noAlt = bad({ component: 'media', props: { src: '/a.png' } });
    expect(noAlt.ok).toBe(false);
    expect(noAlt.errors.some((e) => e.path.endsWith('.alt'))).toBe(true);
    // Empty alt is the explicit decorative spelling and must pass.
    expect(bad({ component: 'media', props: { src: '/a.png', alt: '' } }).ok).toBe(true);
    expect(bad({ component: 'media', props: { src: '/a.png', alt: 'a', bordered: 'yes' } }).ok).toBe(false);
    expect(bad({ component: 'media', props: { src: 42, alt: 'a' } }).ok).toBe(false);
  });
});
