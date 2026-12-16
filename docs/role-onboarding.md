# Role onboarding

AtomSystem has three entry points. The guide page renders the same content
from `components/guide/GuideRoleOnboarding.tsx` (ko/en/ja).

## Designer

1. Pull the manifest in the Figma plugin to sync components and variables.
2. Load a template (`login`, `settings`, `list-detail`, mobile screens) in
   the Plan tab and assemble the screen from synced components.
3. Use token variables only; raw values are caught by drift checks.
4. Use the Drift tab to decide whether Figma or code is the source of truth.

## Developer

1. `npx atomsystem init --tailwind` or `--no-tailwind`.
2. `npx atomsystem add button card` — copy only what you need.
3. Start from `templates/*.template.json`, validate with `plan --check`.
4. Generate React with `plan --code`; put `manifest --check` in CI.

## Non-designer

1. Describe the screen in conversation ("make a login screen").
2. The AI builds a plan from a template and validates it against the manifest.
3. Fix errors from did-you-mean suggestions, or rephrase.
4. A passing plan assembles in Figma or becomes React code.
