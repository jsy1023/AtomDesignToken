import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// Task 3 마지막 슬라이스: 스튜디오 UI에서 승인/반려 판정을 기록할 수 있어야
// 한다. API(1344ae3)와 MCP(07f95f9)는 연결됐지만 UI가 없어 사람은 여전히
// 수동 JSON을 써야 했다. 배포 SPA(Gateway Hub)와 내장 fallback Plan 탭
// 양쪽 모두 같은 /api/studio/feedback 을 써야 한다.
const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf-8');

describe('studio judgment feedback UI', () => {
  it('Gateway Hub panel records approve/reject via the feedback API', () => {
    const src = read('components/studio/workspace/GatewayHubWorkspace.tsx');
    expect(src).toContain('/api/studio/feedback');
    expect(src).toContain("'approve'");
    expect(src).toContain("'reject'");
    // 사유 태그는 쉼표 입력에서 배열로 변환해 보낸다.
    expect(src).toMatch(/reasons[^;]*split\(/);
    expect(src).toContain("t('feedbackApprove')");
    expect(src).toContain("t('feedbackReject')");
  });

  it('feedback copy exists in ko/en/ja studio messages', () => {
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = JSON.parse(read(`messages/${locale}.json`));
      const studio = messages.studioPage;
      for (const key of [
        'feedbackTitle',
        'feedbackDesc',
        'feedbackSubject',
        'feedbackReasons',
        'feedbackNote',
        'feedbackApprove',
        'feedbackReject',
        'feedbackRecorded',
        'feedbackSubjectRequired',
        'feedbackSummary',
      ]) {
        expect(studio[key], `${locale}.${key}`).toBeTruthy();
      }
    }
  });

  it('fallback Plan tab offers one-click judgment with validation context', () => {
    // 1219 Task 5: fallback HTML moved to src/studio/studioHtml.ts.
    const src = read('src/studio/studioHtml.ts');
    expect(src).toContain('id="judgment-subject"');
    expect(src).toContain("recordJudgment('approve')");
    expect(src).toContain("recordJudgment('reject')");
    expect(src).toContain("fetch('/api/studio/feedback'");
    // 검증 오류 코드와 plan 컴포넌트가 판정에 함께 실려야 집계가 의미 있다.
    expect(src).toContain('errorCodes');
    expect(src).toContain('lastPlanErrorCodes');
  });
});
