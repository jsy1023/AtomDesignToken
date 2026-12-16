import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { formatConversationLines, simulateConversation } from '../lib/services/conversationSimulator';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('conversational design simulator (plan -> validate -> fix -> code)', () => {
  it('runs a scripted conversation end to end, fixing AI typos', () => {
    const result = simulateConversation(
      [
        {
          prompt: '습관 목록 화면 만들어줘',
          plan: {
            id: 'habit-list',
            name: 'Habit list',
            root: {
              component: 'contaner',
              layout: { direction: 'vertical', gapToken: '--atom-space-4' },
              children: [
                { component: 'Card', children: [{ component: 'badge', text: '오늘' }] },
                { component: 'Buton', props: { variant: 'primar', children: '추가' }, tokenRefs: ['var(--atom-color-primar)'] },
              ],
            },
          },
        },
        {
          prompt: '하단 내비도 넣어줘',
          plan: {
            id: 'habit-nav',
            name: 'Habit nav',
            root: {
              component: 'container',
              children: [{ component: 'bottom-nav', props: { children: '홈/통계/설정' } }],
            },
          },
        },
      ],
      manifest,
      { syncedComponentIds: ['container', 'card', 'badge', 'button'] }
    );
    expect(result.ok).toBe(true);
    expect(result.stoppedAt).toBeNull();
    const [first, second] = result.turns;
    expect(first.initialErrors.length).toBeGreaterThan(0);
    expect(first.fixes.length).toBeGreaterThan(0);
    expect(first.remainingErrors).toEqual([]);
    expect(first.code).toContain("import { Button } from '@/components/ui/Button';");
    expect(first.code).toContain('추가');
    expect(first.code).not.toContain('#');
    expect(first.figma?.ready).toBe(true);
    // Second turn was valid as emitted; bottom-nav not synced yet.
    expect(second.initialErrors).toEqual([]);
    expect(second.fixes).toEqual([]);
    expect(second.figma?.ready).toBe(false);
    expect(second.figma?.missingComponentIds).toContain('bottom-nav');
    expect(formatConversationLines(result).join('\n')).toContain('습관 목록 화면');
  });

  it('stops the conversation on off-system plans and generates no code', () => {
    const result = simulateConversation(
      [
        { prompt: '버튼 하나', plan: { root: { component: 'button', props: { variant: 'primary', children: '확인' } } } },
        { prompt: '빨간 히어로 섹션', plan: { root: { component: 'fancy-hero', tokenRefs: ['#ff0000'] } } },
        { prompt: '이건 실행되면 안 돼', plan: { root: { component: 'button', props: { children: 'x' } } } },
      ],
      manifest
    );
    expect(result.ok).toBe(false);
    expect(result.stoppedAt).toBe(1);
    expect(result.turns).toHaveLength(2);
    expect(result.turns[0].code).toContain('확인');
    expect(result.turns[1].code).toBeNull();
    expect(result.turns[1].remainingErrors.map((e) => e.code)).toContain('unknown-component');
  });

  it('does not mutate the scripted plans', () => {
    const plan = { root: { component: 'Buton', props: { variant: 'primar', children: '저장' } } };
    const snapshot = JSON.stringify(plan);
    const result = simulateConversation([{ prompt: '저장 버튼', plan }], manifest);
    expect(result.ok).toBe(true);
    expect(JSON.stringify(plan)).toBe(snapshot);
  });
});
