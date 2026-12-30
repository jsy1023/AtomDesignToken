# 🏛️ AtomSystem (`atomsystem`)

> **Stop AI from hardcoding your UI.**  
> **Zero-Hardcoding W3C DTCG Design Token Engine, AI Coding Guardrails & Code-First Local Studio.**

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/atomsystem.svg)](https://www.npmjs.com/package/atomsystem)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Hardcoding](https://img.shields.io/badge/Hardcoding-0%25-emerald.svg)](#-zero-hardcoding-refactor-engine)
[![W3C DTCG](https://img.shields.io/badge/W3C_DTCG-Compliant-blue.svg)](https://design-tokens.github.io/community-group/format/)

---

## 💡 Why AtomSystem?

AI coding assistants (Cursor, Claude Code, Antigravity, Windsurf) build fast—but without strict design guardrails, they scatter arbitrary `#HEX` colors, `text-blue-500`, `p-[13px]`, and raw `<button>` tags across every screen.

**AtomSystem enforces end-to-end consistency from Tokens to Templates:**
1. **Single Source of Truth (`tokens/tokens.json`)**: W3C DTCG semantic tokens compiled into zero-runtime `css/atom-ui.css`.
2. **Zero-Hardcoding Refactor Engine**: Scan existing codebases and automatically rewrite hardcoded colors, spacing, and radii into semantic tokens (`npx atomsystem refactor --fix`).
3. **AI Agent Guardrails (`init` / `skill install`)**: Automatically installs `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, `.agents/skills/atomsystem/SKILL.md`, and `atom.uxPattern.md` so AI follows your design rules.
4. **Code-First Local Studio & Docs (`npx atomsystem studio`)**: A zero-config local GUI (`localhost:4000`) with a 4-step Onboarding Wizard, live `esbuild` component preview directly from your `.tsx` source files, and a built-in **Project Design Docs** tab.

---

## 🏛️ 4-Tier Architecture

```
[1. W3C DTCG Tokens] ──> [2. UI Components] ──> [3. Content Blocks] ──> [4. UX Patterns]
  tokens/tokens.json        components/ui/         components/blocks/      atom.uxPattern.md
```

---

## Tailwind CSS (optional)

Packaged components and blocks render with atom CSS only (`css/atom-ui.css`) — no Tailwind needed, and `npx atomsystem init` defaults to that mode. Tailwind is only for utility classes in your own code: if you want those, run `npx atomsystem init --tailwind` to record the choice, install `tailwindcss` and `@tailwindcss/postcss`, enable the PostCSS plugin, and add `@import "tailwindcss";` to your global CSS.

If your project has no Tailwind PostCSS setup yet, add `postcss.config.mjs` at the project root (installing the package alone does not enable it):

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

## ⚡ Quick Start (30 Seconds)

### 1. Initialize & Launch Guided Onboarding
Run `init` in your React, Next.js, or Vite project root:

```bash
npx atomsystem init
```

This sets up your SSOT files (`tokens/tokens.json`, `css/atom-ui.css`), AI instruction files (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `SKILL.md`), and opens the **4-Step Onboarding Wizard** in your browser:
* **Existing Project**: Scan your codebase → extract brand colors & component candidates → tokenize & apply directly to source files.
* **New Project**: Pick a starter brand preset → customize tokens & components → save to `tokens.json` & `atom-ui.css`.

*(Headless / CI mode: `npx atomsystem init --no-browser`)*

---

### 2. Scan & Auto-Fix Hardcoded UI (`refactor`)

```bash
# Scan and report hardcoded HEX, Tailwind color/spacing literals
npx atomsystem refactor

# Auto-replace with semantic CSS variables
npx atomsystem refactor --fix

# Suggest the nearest semantic token (CIE Lab Delta-E) for arbitrary HEX
# and report raw HTML tags with their @/components/ui migration hint
npx atomsystem refactor --suggest
```

---

### 3. Local Studio & Code-First Design Docs

```bash
npx atomsystem studio
```

* **Live Code Preview**: Automatically bundles and mounts your project's actual `.tsx` components inside a sandboxed preview frame—no `.stories.tsx` boilerplate required.
* **Project Docs Tab (`/studio/docs`)**: View your project's semantic tokens, live component previews, usage snippets, and UX pattern checklists in one place.

---

### 4. Add Components & Blocks

```bash
npx atomsystem list
npx atomsystem recipe            # 목적(로그인·관리자 목록·설정 등)으로 시작
npx atomsystem recipe login --apply
npx atomsystem add button
npx atomsystem add modal
npx atomsystem add realtime-chart
```

---

## 🛠️ CLI Reference

| Command | Description |
| :--- | :--- |
| `npx atomsystem init [--json]` | Initialize AI rules, 4-tier specs, W3C tokens, CSS, and launch onboarding (--json reports written/kept files, components, manifest for agents/CI) |
| `npx atomsystem refactor [dir...] [--check\|--fix\|--suggest] [--json]` | Scan for hardcoded UI literals (`--check` is the CI gate and also fails on raw tags, `--json` emits every match as one object; `--fix` to auto-rewrite; the dry run previews everything `--fix` would change, including arbitrary HEX matched to the nearest semantic token by CIE Lab Delta-E — `--fix` rewrites close matches only — and report raw `<button>`/`<input>`/`<select>`/`<textarea>`/`<table>` with `@/components/ui` migration hints) |
| `npx atomsystem studio` | Launch Local Studio, Code-First Preview & Project Docs (`http://localhost:4000`) |
| `npx atomsystem skill install [--json]` | Install/sync Agent Skill for Cursor, Claude Code, and Antigravity (`--json` reports written/kept guides) |
| `npx atomsystem build:tokens [--json]` | Compile `tokens/tokens.json` into `css/atom-ui.css` (alias `compile`; `--json` reports written CSS/manifest and registry errors as one object) |
| `npx atomsystem add <name> [--force] [--json]` | Add verified UI components or blocks into your project (existing files are kept unless `--force`; `--json` reports installed/kept/error per item) |
| `npx atomsystem submit <file|-> [--json]` / `sync [--json]` | Register & scaffold an AI component spec (`register` alias; `-` reads stdin) / recompile the SSOT registry + manifest from `components/ui` (`--json` reports component, files written, counts and errors as one object) |
| `npx atomsystem recipe [id] [--apply] [--json]` | Purpose-first starting recipes (login, admin-list, settings, dashboard, mobile-list, mobile-detail, ai-chat, onboarding-wizard, pricing, search-results, landing-saas, landing-devtool, landing-editorial); `--apply` installs the needed components + template, keeping existing files unless `--force`; `--apply --json` reports installed/kept components and template as one JSON object |
| `npx atomsystem list [--json]` | List all available components and blocks |
| `npx atomsystem manifest` | Generate the `atom.manifest.json` contract (`--check` verifies studio/project drift and `templates/*.template.json` references, `--json` machine-readable report) |
| `npx atomsystem mcp` | Built-in MCP server for AI agents (stdio JSON-RPC, zero-dependency): live SSOT tools — project status, components, tokens, recipes, plan validate/fix/codegen, audit — execution tools `apply_theme` / `install_components` / `run_doctor` (all `dryRun`-capable, writes confined to the project root), judgment feedback tools `record_judgment` / `get_feedback_report` (project-local `.atomsystem/judgments.json` log), workflow prompts `build_screen_from_recipe` / `build_homepage` (no-slop landing playbook) / `audit_and_fix_hardcoding` / `switch_project_theme` (`prompts/list`, `prompts/get`), plus manifest/tokens/guidelines resources. `--print-config` prints a `.mcp.json` snippet, `--write-config` creates/merges it (`--json` reports path/created), `init --mcp` wires it during setup |
| `npx atomsystem doctor [--fix] [--json]` | Self-diagnosis for an installed project: tokens/CSS presence + global CSS link, tsconfig `@/*` alias, manifest + AI-instruction drift, `.mcp.json` wiring, installed-component dependencies, WCAG AA contrast. Read-only by default; `--fix` repairs the mechanical problems (never contrast or malformed config) and re-checks |
| `npx atomsystem ci init [--force] [--budget=<gzipKB>]` | Write `.github/workflows/atomsystem-guard.yml` so pull requests run the same gates as locally: `check`, `refactor --check`, `tokens --contrast`, `bundle --budget=30`. An existing different workflow is kept unless `--force` |
| `npx atomsystem check [--json]` | CI gate: verify manifest + AI instructions are in sync (`--json` one object covering both halves; `check manifest|instructions --json` for one half) (`check slop [dir...] [--json]` runs the Anti-AI-Slop audit — gradients/glow/decorative shadows/hover lifts/nested cards/monotone grids/badge spam/duplicate h1-main-footer/heading-level skips/cliche copy; slop errors exit 1, warnings pass) |
| `npx atomsystem plan --check <file|->` | Validate a composition plan against the manifest + Anti-AI-Slop audit (nested cards/monotone grids/badge spam/cliche copy; landing/homepage plans need one h1 + footer, `--homepage` forces it; slop errors exit 1, warnings pass) (`--code` emits React JSX / semantic HTML / Vue SFC via `--format=react|html|vue`, `--figma` dry-runs assembly (unsynced components exit 1), `--fix` auto-fixes safe mappings, `--diff <a> <b>` diffs two plans) |
| `npx atomsystem tokens --audit` | Report used/unused tokens (`--contrast` WCAG audit, `--rename=<old>=<new>` dry-run impact, `--export-figma` DTCG variables JSON) |
| `npx atomsystem bundle` | Report component source/gzip sizes (`--budget=<gzipKB>` fails over budget) |
| `npx atomsystem release --check` | Release readiness gates (version/changelog/manifest/instructions/docs/tests, `--json`) |
| `npx atomsystem instructions` | Generate AI instruction block from manifest (`--write [--json]` reports created/updated/repaired/unchanged per guide file, `--check [--json]`) |

---

## 🔭 Explore

- [Themes](https://system.atomground.com/en/themes) (`/themes`) — 82 brand themes with light/dark filtering; apply one with `npx atomsystem theme --set=<id>` (`--json` reports the applied theme/files; `--list --json` lists themes)
- [Recipes](https://system.atomground.com/en/recipes) (`/recipes`) — 13 purpose-first starting recipes with a live plan playground (React / HTML / Vue output)
- [Components](https://system.atomground.com/en/components) — all 52 registered components with live previews
- [Local Studio guide](https://system.atomground.com/en/studio) — the Figma ↔ Studio ↔ Code ↔ MCP gateway flow and `doctor` checklist

Contributors: `npm run build:figma` typechecks and bundles the Figma plugin (`packages/figma-plugin`); CI runs it on every pull request.

---

## 📄 License
MIT License © 2026 [AtomGround](https://system.atomground.com)
