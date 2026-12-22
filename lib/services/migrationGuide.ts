// Version migration guide generation from CHANGELOG.md.
//
// Upgrading a design system is where silent breakage hides: renamed
// tokens, removed variants, new prerequisites. This pure core parses
// the changelog into version sections, selects the range being crossed,
// flags likely-breaking items, and renders a migration guide with an
// action checklist tied to the CLI gates that actually exist
// (manifest/instructions/plan/tokens checks).

export interface ChangelogSection {
  /** 'Unreleased' or a semver like '0.19.0' (leading v stripped). */
  version: string;
  /** category (Added/Changed/Fixed/Removed/...) -> bullet items */
  categories: Record<string, string[]>;
}

export interface MigrationGuide {
  from: string;
  to: string;
  sections: ChangelogSection[];
  breaking: string[];
  markdown: string;
}

const BREAKING_KEYWORDS = [
  'breaking', 'removed', 'remove', 'renamed', 'rename',
  '제거', '삭제', '이름 변경', '호환되지', '더 이상',
];

export function parseChangelog(markdown: string): ChangelogSection[] {
  const sections: ChangelogSection[] = [];
  let section: ChangelogSection | null = null;
  let category = 'Changed';
  for (const line of markdown.split('\n')) {
    const versionMatch = line.match(/^##\s+(?:v?(\d+\.\d+\.\d+)|Unreleased)/i);
    if (versionMatch) {
      section = { version: versionMatch[1] ?? 'Unreleased', categories: {} };
      sections.push(section);
      category = 'Changed';
      continue;
    }
    const categoryMatch = line.match(/^###\s+(.+?)\s*$/);
    if (categoryMatch && section) {
      category = categoryMatch[1];
      continue;
    }
    const itemMatch = line.match(/^[-*]\s+(.+)$/);
    if (itemMatch && section) {
      (section.categories[category] ??= []).push(itemMatch[1].trim());
    }
  }
  return sections;
}

/** -1 / 0 / 1 semver compare; 'Unreleased' sorts after every release. */
export function compareVersions(a: string, b: string): number {
  const rank = (v: string) => (v === 'Unreleased' ? [Infinity, 0, 0] : v.replace(/^v/, '').split('.').map(Number));
  const [ra, rb] = [rank(a), rank(b)];
  for (let i = 0; i < 3; i++) {
    if ((ra[i] ?? 0) !== (rb[i] ?? 0)) return (ra[i] ?? 0) < (rb[i] ?? 0) ? -1 : 1;
  }
  return 0;
}

export function isBreakingItem(category: string, item: string): boolean {
  if (/removed|breaking/i.test(category)) return true;
  const lower = item.toLowerCase();
  return BREAKING_KEYWORDS.some((k) => lower.includes(k));
}

const SEMVER_PATTERN = /^v?\d+\.\d+\.\d+$/i;

function normalizeVersion(value: string): string {
  const trimmed = value.trim();
  return /^unreleased$/i.test(trimmed) ? 'Unreleased' : trimmed.replace(/^v/i, '');
}

/**
 * Parse a `--migration=<from>..<to>` range. Anything that is not a real
 * forward range used to produce an empty guide with exit 0 — a typo'd
 * version (`banana..xyz`), a reversed range, or a third `..extra`
 * segment all reported "breaking 후보 없음", the exact false reassurance
 * a migration guide must never give. Surrounding spaces and a leading
 * `v` are normalized like the other CLI id inputs.
 */
export function parseMigrationRange(
  raw: string
): { from: string; to: string } | { error: string } {
  const parts = raw.split('..');
  if (parts.length !== 2) {
    return { error: `--migration 범위는 <from>..<to> 형식이어야 합니다: "${raw}"` };
  }
  const [fromRaw, toRaw] = parts.map((p) => p.trim());
  if (!SEMVER_PATTERN.test(fromRaw)) {
    return { error: `--migration 시작 버전은 x.y.z 형식이어야 합니다: "${fromRaw}"` };
  }
  if (!SEMVER_PATTERN.test(toRaw) && !/^unreleased$/i.test(toRaw)) {
    return { error: `--migration 도착 버전은 x.y.z 또는 unreleased여야 합니다: "${toRaw}"` };
  }
  const from = normalizeVersion(fromRaw);
  const to = normalizeVersion(toRaw);
  if (compareVersions(from, to) >= 0) {
    return { error: `--migration 범위는 낮은 버전에서 높은 버전으로 가야 합니다: ${from}..${to}` };
  }
  return { from, to };
}

/**
 * Build the migration guide for crossing from `from` (exclusive) to
 * `to` (inclusive). `to` may be 'Unreleased' for the next release.
 */
export function generateMigrationGuide(
  changelogMarkdown: string,
  range: { from: string; to: string }
): MigrationGuide {
  const from = normalizeVersion(range.from);
  const to = normalizeVersion(range.to);
  const sections = parseChangelog(changelogMarkdown)
    .filter((s) => compareVersions(s.version, from) > 0 && compareVersions(s.version, to) <= 0)
    // Oldest first: the order a user actually crosses them.
    .sort((a, b) => compareVersions(a.version, b.version));

  const breaking: string[] = [];
  for (const section of sections) {
    for (const [category, items] of Object.entries(section.categories)) {
      for (const item of items) {
        if (isBreakingItem(category, item)) breaking.push(`[${section.version}] ${item}`);
      }
    }
  }

  const lines: string[] = [
    `# 마이그레이션 가이드: v${from} → ${to === 'Unreleased' ? '다음 릴리스 (Unreleased)' : `v${to}`}`,
    '',
    '`atomsystem release --migration`으로 CHANGELOG에서 생성.',
    '',
    '## 먼저 확인할 것 (breaking 후보)',
    '',
  ];
  if (breaking.length === 0) lines.push('breaking 후보 없음. 아래 체크리스트만 수행하면 된다.', '');
  else {
    for (const item of breaking) lines.push(`- ⚠️ ${item}`);
    lines.push('');
  }

  lines.push(
    '## 업그레이드 체크리스트',
    '',
    '1. 패키지 업데이트 후 `npx atomsystem manifest`로 manifest 재생성',
    '2. `npx atomsystem instructions --write`로 AI 지시문 블록 갱신, `--check`로 확인',
    '3. 템플릿/plan 검증: `npx atomsystem plan --check templates/<name>.template.json`',
    '4. 토큰 변화 확인: `npx atomsystem tokens --cleanup` (진짜 미사용/소스 참조 분리)',
    '5. 대비 회귀 확인: `npx atomsystem tokens --contrast`',
    '6. Figma 사용 시 플러그인에서 재동기화 후 drift 보고 확인',
    ''
  );

  for (const section of sections) {
    lines.push(`## ${section.version === 'Unreleased' ? 'Unreleased (다음 릴리스)' : `v${section.version}`}`, '');
    const categories = Object.entries(section.categories);
    if (categories.length === 0) lines.push('(기록된 변경 없음)', '');
    for (const [category, items] of categories) {
      lines.push(`### ${category}`, '');
      for (const item of items) lines.push(`- ${item}`);
      lines.push('');
    }
  }
  if (sections.length === 0) {
    lines.push(`CHANGELOG에 v${from} 이후 ${to}까지의 섹션이 없다. 범위를 확인할 것.`, '');
  }

  return { from, to, sections, breaking, markdown: lines.join('\n') };
}
