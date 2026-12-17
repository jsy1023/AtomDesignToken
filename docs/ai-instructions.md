# AI instruction surfaces (generated from manifest)

`AGENTS.md`, `CLAUDE.md`, `.cursorrules` and `GEMINI.md` used to be
hand-copied snapshots of the component/token registry, so they drifted
(stale SSOT paths, missing components, wrong variant vocabulary).

The registry section of each file is now generated deterministically from
`atom.manifest.json` between markers:

```md
<!-- BEGIN atomsystem:generated (do not edit; run: npx atomsystem instructions --write) -->
... registered components / tokens / templates / plan rules ...
<!-- END atomsystem:generated -->
```

Everything outside the markers stays hand-written.

## Design rules (mandatory, verifiable)

The generated block also carries `AI_DESIGN_RULES`
(`lib/services/aiInstructions.ts`), added after an agent claimed a screen
was built with atomsystem when it had only copied token values and
hand-rolled the surfaces in custom CSS, then reported it complete without
rendering it. In short, agents must:

1. Build screens only from registered components; custom CSS is for layout
   spacing/positioning only, never re-implementing a component surface.
2. Reference tokens only as `var(--atom-*)` / token ids — copying a
   token's current value is hardcoding.
3. Install components through the consumer path (`init` →
   `recipe --apply` / `add`) and import the installed source.
4. Report a missing component instead of faking it with custom CSS.
5. Back any "built with atomsystem" claim with an element → component id →
   rendered DOM `atom-*` class → source file mapping.
6. Apply background/surface token colors on the outermost wrapper and
   verify the background is distinct from cards.
7. Render and inspect (screenshot / DOM classes) before reporting
   complete; unverified work must be reported as unverified.

## Commands

```bash
npx atomsystem instructions                      # print the generated block
npx atomsystem instructions --target=all --write # upsert into AGENTS/CLAUDE/.cursorrules/GEMINI
npx atomsystem instructions --target=all --check # exit 1 if missing/stale (CI)
```

Targets: `agents` (AGENTS.md), `claude` (CLAUDE.md), `cursor`
(.cursorrules), `gemini` (GEMINI.md), `all`. `--manifest=<path>` reads a
manifest elsewhere.

After changing tokens/components/templates, refresh in order:

```bash
npx atomsystem manifest
npx atomsystem instructions --target=all --write
```

`npx atomsystem init` does this automatically: it installs the example
templates (dashboard, mobile-list, mobile-detail-form), generates the
manifest, and upserts the instruction block into all four target files.
Existing hand-written content and user-edited templates are preserved on
re-init.

## 스냅샷 크기 가드 (CI)

생성 파일(manifest, AI 지시문 4종, 템플릿 갤러리, 컴포넌트 레지스트리)은
`lib/services/snapshotGuard.ts`의 바이트 예산 안에 있어야 하며,
`tests/snapshotGuard.test.ts`가 CI에서 강제한다. 갑작스러운 크기 증가는
중복 생성이나 생성기 회귀 신호이므로, 예산을 올리기 전에 원인을 먼저 확인한다.
CI는 추가로 `manifest --check`, `instructions --check`, `release --check`를 실행한다.
