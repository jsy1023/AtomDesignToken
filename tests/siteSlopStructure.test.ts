import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { auditSlopSource } from '../lib/services/slopAudit';

const root = process.cwd();

function walk(dir: string): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walk(path.join(dir, e.name))
      : e.name.endsWith('.tsx')
        ? [path.join(dir, e.name)]
        : [],
  );
}

describe('own site structural slop', () => {
  it('app/components have no nested cards, badge spam, hover lift, glow blur, or landmark breaks', () => {
    const findings = [...walk('app'), ...walk('components')].flatMap((file) =>
      auditSlopSource({ file, content: fs.readFileSync(path.join(root, file), 'utf8') })
        .filter((f) => ['nested-card', 'badge-spam', 'hover-lift', 'glow-blur', 'heading-landmark'].includes(f.rule))
        .map((f) => `${file}: ${f.rule} ${f.message}`),
    );
    expect(findings).toEqual([]);
  });

  it('status badges/callouts use semantic tokens, not raw Tailwind palette classes', () => {
    // 상태 의미가 분명한 배지·콜아웃은 --atom-color-{success,danger,warning}(-subtle)와
    // --accent-primary 시맨틱 토큰을 쓴다. subtle 토큰이 다크에서 color-mix로 적응하므로
    // dark: 원시 색상 쌍이 다시 들어오면 실패한다. --atom-palette-* 토큰 id는 제외.
    const files = [
      'components/patterns/PatternCard.tsx',
      'components/patterns/PatternDetailView.tsx',
      'components/patterns/PatternSplitLayout.tsx',
      'components/patterns/PatternDocsLayout.tsx',
      'components/docs/ComponentDocCard.tsx',
      'components/studio/StudioBrandSettings.tsx',
      'components/guide/GuideWorkflowSection.tsx',
    ];
    const rawStatusColor = /-(?:emerald|rose|amber|blue|violet)-\d{2,3}\b/g;
    const findings = files.flatMap((file) => {
      const content = fs
        .readFileSync(path.join(root, file), 'utf8')
        .replace(/--atom-palette-[a-z]+-\d+/g, '');
      return [...content.matchAll(rawStatusColor)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });

  it('app/components use semantic tokens, not raw chromatic palette classes', () => {
    // 유채색 원시 팔레트(blue/emerald/rose/amber 등)도 다크 쌍을 손으로 맞춰야 하고
    // 테마 프리셋을 바꿔도 목업·차트 색이 따라오지 않는다. --accent-primary와
    // --atom-color-{success,danger,warning}(-subtle) 시맨틱 토큰만 쓴다.
    // 가이드·가져오기 모달의 예시 문자열 속 하드코딩 예시는 의도된 표기라 제외한다.
    const rawChromatic =
      /-(?:blue|emerald|rose|amber|violet|green|red|yellow|orange|sky|teal|indigo|purple|pink|cyan|lime)-\d{2,3}\b/g;
    const findings = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs
        .readFileSync(path.join(root, file), 'utf8')
        .replace(/--atom-palette-[a-z]+-\d+/g, '')
        .replace(/atom-u-[a-z-]*palette-[a-z]+-\d+/g, '')
        .replace('text-blue-500', '')
        .replace('bg-blue-600', '');
      return [...content.matchAll(rawChromatic)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });

  it('app/components use semantic tokens, not raw neutral palette classes', () => {
    // 중립 원시 색상(neutral/gray/zinc/stone/slate)은 다크 쌍을 손으로 맞춰야 하고
    // neutral-150·neutral-750 같은 없는 단계는 조용히 렌더링되지 않는다.
    // --bg-*/--border-*/--text-* 시맨틱 토큰(고정 다크 프리뷰는 --atom-palette-*)만 쓴다.
    const rawNeutral = /-(?:neutral|gray|zinc|stone|slate)-\d{2,3}\b/g;
    const findings = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs
        .readFileSync(path.join(root, file), 'utf8')
        .replace(/--atom-palette-[a-z]+-\d+/g, '');
      return [...content.matchAll(rawNeutral)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });
  it('fixed white surfaces and hover-white text do not clash with theme tokens', () => {
    // bg-white 고정 표면 위에 text-(--text-primary)를 얹으면 다크에서 밝은 글자가
    // 흰 배경에 묻히고, 밝은 표면 위 hover:text-white는 라이트에서 사라진다.
    // 테마를 따라가는 표면은 --bg-primary, 고정 라이트/다크 목업은 팔레트 토큰 쌍을 쓴다.
    const hoverWhite = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs.readFileSync(path.join(root, file), 'utf8');
      return content.includes('hover:text-white') ? [`${file}: hover:text-white`] : [];
    });
    const fixedWhiteFiles = [
      'components/patterns/PatternSplitLayout.tsx',
      'components/patterns/DeviceMockupView.tsx',
      'components/studio/StudioBrandSettings.tsx',
    ];
    const fixedWhite = fixedWhiteFiles.flatMap((file) => {
      const content = fs.readFileSync(path.join(root, file), 'utf8');
      return /\bbg-white\b/.test(content) ? [`${file}: bg-white`] : [];
    });
    expect([...hoverWhite, ...fixedWhite]).toEqual([]);
  });

  it('app pages, public and studio components use the typography scale, not arbitrary sub-token text sizes', () => {
    // 타이포 스케일 최하단은 --atom-typography-xs(12px, text-xs)인데 app 페이지와
    // 공개 사이트 컴포넌트(docs/guide/tokens/usecases)는 text-[11px]/text-[10px]
    // 임의값으로 스케일 아래 크기를 하드코딩해 왔다.
    // 토큰을 바꿔도 따라오지 않고 본문 가독성 하한도 깨진다.
    // studio(밀도 높은 도구 UI)도 같은 스케일을 쓴다. patterns 중 실제 UI
    // (카드·문서 사이드바/레이아웃·분할 레이아웃)도 마찬가지다. 미니어처 목업
    // 화면(PatternEnterpriseScreens·PatternConsumerScreens·WireframeGraphic·
    // DeviceMockupView)은 축소된 그림이라 스케일 아래 크기를 의도적으로 쓴다.
    const arbitraryText = /text-\[\d+px\]/g;
    const findings = [
      ...walk('app'),
      ...walk('components/docs'),
      ...walk('components/guide'),
      ...walk('components/tokens'),
      ...walk('components/usecases'),
      ...walk('components/studio'),
      'components/patterns/PatternCard.tsx',
      'components/patterns/PatternDocsSidebar.tsx',
      'components/patterns/PatternDocsLayout.tsx',
      'components/patterns/PatternSplitLayout.tsx',
    ].flatMap((file) => {
      const content = fs.readFileSync(path.join(root, file), 'utf8');
      return [...content.matchAll(arbitraryText)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });
  it('app/components have no merged invalid utility classes ending in -2xs', () => {
    // text-2xs 같은 스케일 밖 크기가 앞 클래스에 붙은 형태(font-bold-2xs,
    // gap-1.5-2xs, shrink-0-2xs, border-(--border-subtle)-2xs)는 Tailwind가
    // 생성하지 않아 굵기·간격·보더 색이 조용히 적용되지 않는다.
    // 타이포 스케일 최하단은 text-xs이고, atom-u-shadow-2xs만 등록된 클래스다.
    const merged = /[A-Za-z0-9.)}]-2xs\b/g;
    const findings = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs
        .readFileSync(path.join(root, file), 'utf8')
        .replace(/atom-u-shadow-2xs/g, '');
      return [...content.matchAll(merged)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });
  it('full-screen modal backdrops use the overlay token, not raw bg-black', () => {
    // --atom-overlay-backdrop 토큰이 있는데 사이트 모달이 bg-black/50·60을 직접 쓰면
    // 테마 프리셋이 백드롭에 닿지 않고 농도도 화면마다 달라진다. 색상 스와치 위
    // 라벨(bg-black/75)은 고정 색상 위 표기라 제외하고 fixed inset-0 백드롭만 본다.
    const findings = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs.readFileSync(path.join(root, file), 'utf8');
      return [...content.matchAll(/fixed inset-0[^"']*bg-black\/\d+/g)].map(
        (m) => `${file}: ${m[0]}`,
      );
    });
    expect(findings).toEqual([]);
  });
  it('app/components have no undefined utility classes (animate-in, scrollbar-thin, py-0.2)', () => {
    // tailwindcss-animate/scrollbar 플러그인이 없어 bare animate-in·fade-in·
    // zoom-in-95·scrollbar-thin은 CSS가 생성되지 않고, py-0.2도 Tailwind v4
    // 간격 스케일(0.25 단위) 밖이라 생성되지 않는다. 애니메이션은 atom-ui.css에
    // 등록된 atom-u-animate-in·atom-u-fade-in·atom-u-zoom-in-95를, 스크롤바는
    // globals.css의 studio-scrollbar를, 0.8px 패딩은 py-px를 쓴다.
    const undefinedUtil = /(?<![-\w])(?:animate-in|fade-in|zoom-in-95|scrollbar-thin|py-0\.2)\b/g;
    const findings = [...walk('app'), ...walk('components')].flatMap((file) => {
      const content = fs.readFileSync(path.join(root, file), 'utf8');
      return [...content.matchAll(undefinedUtil)].map((m) => `${file}: ${m[0]}`);
    });
    expect(findings).toEqual([]);
  });
});
