import { describe, expect, it } from 'vitest';
import { readTextFileSync } from './helpers/readText';

const read = (rel: string) => readTextFileSync(new URL(`../${rel}`, import.meta.url).pathname);
const roadmap = read('ROADMAP.md');
const todo = read('TODO.md');
const manifest = JSON.parse(read('atom.manifest.json'));
const templateIds: string[] = manifest.templates.map((t: { id: string }) => t.id);

describe('ROADMAP/TODO sync (1219 Task 6-3)', () => {
  it('ROADMAP Phase 2 UseCases shipped as templates are checked, not left open', () => {
    for (const id of ['dashboard', 'onboarding-wizard', 'ai-chat', 'search-results']) {
      expect(templateIds).toContain(id);
      expect(roadmap).toContain(`\`${id}\``);
    }
    expect(roadmap).not.toContain('- [ ] **엔터프라이즈 SaaS 대시보드 UseCase**');
    expect(roadmap).not.toContain('- [ ] **AI 대화형 인터랙션 UseCase**');
  });

  it('ROADMAP carries a v0.26+ direction with the real remaining work', () => {
    expect(roadmap).toContain('v0.26+');
    // Real Figma verification is still manual/pending — must not read as done.
    expect(roadmap).toContain('- [ ] **실제 Figma 환경 검증**');
    // Breaking token renames stay owner-gated.
    expect(roadmap).toContain('breaking rename');
    expect(roadmap).toContain('오너 승인');
  });

  it('TODO checks the deployed site and lists the v0.26+ backlog', () => {
    expect(todo).toContain('- [x] Vercel 배포 (`system.atomground.com`)');
    expect(todo).toContain('v0.26+');
    expect(todo).toContain('- [ ] 토큰 바인딩 누락 정리');
  });
});
