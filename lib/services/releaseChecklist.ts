/**
 * Release readiness gates. Pure evaluation over facts collected by the CLI,
 * so the same checklist can run in CI, locally, or in tests.
 * Publishing itself is never performed here — this only reports readiness.
 */
export interface ReleaseFacts {
  packageVersion: string | null;
  sourceVersion: string | null;
  changelogHasVersion: boolean;
  changelogHasUnreleased: boolean;
  manifestInSync: boolean;
  instructionsInSync: boolean;
  docsPresent: string[];
  docsMissing: string[];
  testScriptPresent: boolean;
  testFileCount: number;
  publishFilesIncludePostinstall: boolean;
}

export interface ReleaseGate {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
}

export interface ReleaseReport {
  ready: boolean;
  gates: ReleaseGate[];
}

export const REQUIRED_RELEASE_DOCS = [
  'docs/component-registry.md',
  'docs/template-gallery.md',
  'docs/composition-plan.md',
  'docs/ai-instructions.md',
];

export function evaluateReleaseReadiness(facts: ReleaseFacts): ReleaseReport {
  const gates: ReleaseGate[] = [
    {
      id: 'version-match',
      label: '버전 일치 (package.json = ATOM_VERSION)',
      ok: !!facts.packageVersion && facts.packageVersion === facts.sourceVersion,
      detail: `package=${facts.packageVersion ?? '없음'} source=${facts.sourceVersion ?? '없음'}`,
    },
    {
      id: 'changelog',
      label: 'CHANGELOG 항목',
      ok: facts.changelogHasVersion || facts.changelogHasUnreleased,
      detail: facts.changelogHasVersion
        ? '현재 버전 항목 있음'
        : facts.changelogHasUnreleased
          ? 'Unreleased 항목 있음 (발행 전 버전 확정 필요)'
          : 'CHANGELOG에 버전/Unreleased 항목 없음',
    },
    {
      id: 'manifest',
      label: 'manifest drift 없음',
      ok: facts.manifestInSync,
      detail: facts.manifestInSync ? 'in sync' : 'npx atomsystem manifest 실행 필요',
    },
    {
      id: 'instructions',
      label: 'AI 지시문 in sync',
      ok: facts.instructionsInSync,
      detail: facts.instructionsInSync ? 'in sync' : 'npx atomsystem instructions --write 필요',
    },
    {
      id: 'docs',
      label: '필수 문서 존재',
      ok: facts.docsMissing.length === 0,
      detail:
        facts.docsMissing.length === 0
          ? `${facts.docsPresent.length}개 문서 확인`
          : `누락: ${facts.docsMissing.join(', ')}`,
    },
    {
      id: 'tests',
      label: '테스트 게이트 (스크립트+파일)',
      ok: facts.testScriptPresent && facts.testFileCount > 0,
      detail: `test script=${facts.testScriptPresent ? '있음' : '없음'}, 테스트 파일 ${facts.testFileCount}개 (실행은 npm test)`,
    },
    {
      id: 'publish-files',
      label: '배포 파일에 postinstall 포함',
      ok: facts.publishFilesIncludePostinstall,
      detail: facts.publishFilesIncludePostinstall
        ? 'files에 scripts/postinstall.mjs 포함'
        : 'files에 scripts/postinstall.mjs 없음 — npm 설치가 깨짐',
    },
  ];
  return { ready: gates.every((g) => g.ok), gates };
}

export function formatReleaseLines(report: ReleaseReport): string[] {
  const lines = report.gates.map((g) => `${g.ok ? '✅' : '❌'} ${g.label} — ${g.detail}`);
  lines.push(report.ready ? '🚀 릴리스 준비 완료 (발행은 별도 승인)' : '⛔ 릴리스 준비 미완료');
  return lines;
}
