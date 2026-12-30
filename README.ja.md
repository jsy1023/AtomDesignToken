# 🏛️ AtomSystem (`atomsystem`)

> **AIによるUIハードコーディングを防ぐ、W3C DTCG準拠のデザインシステム基盤**  
> **Zero-Hardcoding Design Token Engine, AI Coding Guardrails & Code-First Local Studio.**

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/atomsystem.svg)](https://www.npmjs.com/package/atomsystem)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Hardcoding](https://img.shields.io/badge/Hardcoding-0%25-emerald.svg)](#-2-ハードコーディング自動検出置換-refactor)
[![W3C DTCG](https://img.shields.io/badge/W3C_DTCG-Compliant-blue.svg)](https://design-tokens.github.io/community-group/format/)

---

## 💡 なぜ AtomSystem なのか？

Cursor・Claude Code・Antigravity などのAIコーディングツールは高速にUIを生成できますが、ルールがないと `#3182f6` や `text-blue-500`、`p-[13px]`、生の `<button>` タグを各画面に散乱させ、デザインの一貫性を壊してしまいます。

**AtomSystem はトークンからテンプレートまで全階層の統一性を強制します：**
1. **Single Source of Truth (`tokens/tokens.json`)**: W3C DTCG 準拠のトークンをゼロランタイムの `css/atom-ui.css` へコンパイル。
2. **Zero-Hardcoding Refactor エンジン**: 既存コード内のハードコードされた色・余白・角丸をセマンティックトークンへ一括変換（`npx atomsystem refactor --fix`）。
3. **AI エージェント連携 (`init` / `skill install`)**: `AGENTS.md`・`CLAUDE.md`・`.cursorrules`・`GEMINI.md`・`SKILL.md`・`atom.uxPattern.md` を自動配置し、AIが設計ルールを遵守します。
4. **コードベースのローカル Studio & Docs**: `.stories.tsx` 不要で実際の `.tsx` コンポーネントをライブ描画し、**Docs タブ**でトークン・コンポーネント・UXルールを一元管理します。

---

## 🏛️ 4段階アーキテクチャ

```
[1. W3C DTCG Tokens] ──> [2. UI Components] ──> [3. Content Blocks] ──> [4. UX Patterns]
  tokens/tokens.json        components/ui/         components/blocks/      atom.uxPattern.md
```

---

## ⚡ クイックスタート

### 1. 初期化 & ガイド付きオンボーディング
```bash
npx atomsystem init [--tailwind | --no-tailwind]
```
* AIルールファイル、`tokens/tokens.json`、`css/atom-ui.css` を生成し、ブラウザで **4ステップのオンボーディングウィザード** を起動します。（`--no-browser` でCLIのみ実行可能）

### 2. ハードコーディング自動検出・置換 (`refactor`)
```bash
npx atomsystem refactor
npx atomsystem refactor --fix

# 任意の HEX に最も近いセマンティックトークン（CIE Lab Delta-E）を提案 +
# 生 HTML タグの @/components/ui 移行ヒントをレポート
npx atomsystem refactor --suggest
```

### 3. ローカル Studio & プロジェクト Docs
```bash
npx atomsystem studio
```
* プロジェクト内の実 `.tsx` コンポーネントを即時バンドルしてプレビュー表示し、**Docs タブ**でテーマ・トークン・コンポーネント・UXパターンを確認できます。

### 4. コンポーネント・ブロック追加
```bash
npx atomsystem list
npx atomsystem add button
npx atomsystem add modal
npx atomsystem add realtime-chart
```

---

## 🛠️ CLI リファレンス

| コマンド | 説明 |
| :--- | :--- |
| `npx atomsystem init [--json]` | AIルール、4段階仕様書、W3Cトークン、CSS初期化 & オンボーディング起動（--json: 書込/保持ファイル・コンポーネント・manifestの機械可読レポート） |
| `npx atomsystem refactor [dir...] [--check\|--fix\|--suggest] [--json]` | ハードコーディングの検出レポート（`--check` は CI ゲートで生タグも失敗、`--json` は全マッチを1つのオブジェクトで出力、`--fix` で自動置換。dry run は `--fix` が変える全てをプレビューし、任意の HEX を CIE Lab Delta-E で最も近いセマンティックトークンに提案 — `--fix` は近いマッチだけ置換 — し、生の `<button>`/`<input>`/`<select>`/`<textarea>`/`<table>` に `@/components/ui` 移行ヒントを表示） |
| `npx atomsystem studio` | ローカル Studio・コードプレビュー・Docs 起動（`http://localhost:4000`） |
| `npx atomsystem skill install [--json]` | Cursor / Claude Code / Antigravity 用 Agent Skill インストール（`--json` は書き込み/保持ガイドを報告） |
| `npx atomsystem build:tokens [--json]` | `tokens/tokens.json` を `css/atom-ui.css` へコンパイル（別名 `compile`；`--json` は書き込んだ CSS/manifest とレジストリのエラーを1つのオブジェクトで報告） |
| `npx atomsystem add <name> [--force] [--json]` | 検証済みコンポーネントやブロックをプロジェクトへ追加（既存ファイルは `--force` なしでは保持、`--json` は項目ごとのインストール/保持/エラーを報告） |
| `npx atomsystem submit <file|-> [--json]` / `sync [--json]` | AI コンポーネント仕様の登録・スキャフォールド（`register` 別名、`-` は stdin）/ `components/ui` から SSOT レジストリ+manifest を再コンパイル（`--json` はコンポーネント・書き込みファイル・件数・エラーをオブジェクト1つで報告） |
| `npx atomsystem recipe [id] [--apply] [--json]` | 目的別スターターレシピ（login, admin-list, settings, dashboard, mobile-list, mobile-detail, ai-chat, onboarding-wizard, pricing, search-results, landing-saas, landing-devtool, landing-editorial）; `--apply` は必要なコンポーネントとテンプレートをインストールし、既存ファイルは `--force` なしでは保持; `--apply --json` はインストール/保持されたコンポーネントとテンプレートを JSON オブジェクト 1 つで報告 |
| `npx atomsystem list [--json]` | 利用可能なコンポーネント・ブロック一覧を表示 |
| `npx atomsystem manifest` | `atom.manifest.json` 契約を生成（`--check` で studio/プロジェクトの drift と `templates/*.template.json` 参照を検証、`--json` で機械可読レポート） |
| `npx atomsystem mcp` | AI エージェント向け内蔵 MCP サーバー（stdio JSON-RPC、依存なし）: リアルタイム SSOT ツール — プロジェクト状態・コンポーネント・トークン・レシピ・plan 検証/修正/コード生成・監査 — 実行ツール `apply_theme`/`install_components`/`run_doctor`（すべて `dryRun` 対応、書き込みはプロジェクトルート内に限定）、判定フィードバックツール `record_judgment`/`get_feedback_report`（プロジェクトローカル `.atomsystem/judgments.json` ログ）、ワークフロープロンプト `build_screen_from_recipe`/`build_homepage`（ノースロップ・ランディング）/`audit_and_fix_hardcoding`/`switch_project_theme`（`prompts/list`、`prompts/get`）、manifest/tokens/guidelines リソース。`--print-config` は `.mcp.json` スニペット出力、`--write-config` は作成/マージ（`--json` は path/created を報告）、`init --mcp` は初期化時に接続 |
| `npx atomsystem doctor [--fix] [--json]` | インストール済みプロジェクトの自己診断: トークン/CSS の有無とグローバル CSS リンク、tsconfig `@/*` alias、manifest・AI 指示の drift、`.mcp.json` 接続、インストール済みコンポーネント依存、WCAG AA コントラスト。既定は読み取り専用、`--fix` は機械的な問題だけを直して（コントラストや壊れた設定には触れない）再点検 |
| `npx atomsystem ci init [--force] [--budget=<gzipKB>]` | `.github/workflows/atomsystem-guard.yml` を生成し、PR でもローカルと同じゲート（`check`、`refactor --check`、`tokens --contrast`、`bundle --budget=30`）を実行。内容の異なる既存ワークフローは `--force` なしでは保持 |
| `npx atomsystem check [--json]` | CI ゲート: manifest・AI 指示の同期を検証（`--json` は両半分を含むオブジェクト1つ、片方だけは `check manifest|instructions --json`）（`check slop [dir...] [--json]` は Anti-AI-Slop 監査 — グラデーション・グロー・装飾シャドウ・ホバーリフト・カードの入れ子・単調な3列グリッド・バッジ乱用・h1/main/footer の重複・見出しレベルの飛ばし・決まり文句、スロップエラーは exit 1・警告は通過） |
| `npx atomsystem plan --check <file|->` | composition plan を manifest に対して検証 + Anti-AI-Slop 監査（カードの入れ子・3列カードの反復・バッジ過多・決まり文句、ランディング/ホームページ plan は h1 1つ+footer 必須・`--homepage` で強制、スロップエラーは exit 1・警告は通過）（`--code --format=react|html|vue` で React JSX・セマンティック HTML・Vue SFC 生成、`--figma` で組み立て dry-run（未同期コンポーネントがあれば exit 1）、`--fix` で安全なマッピングを自動修正） |
| `npx atomsystem tokens --audit` | 使用/未使用トークンを報告（`--contrast` WCAG 監査、`--rename=<旧>=<新>` dry-run 影響） |
| `npx atomsystem bundle` | コンポーネントのソース/gzip サイズを報告（`--budget=<gzipKB>` で予算超過時に失敗） |
| `npx atomsystem instructions` | manifest から AI 指示ブロックを生成（`--write [--json]` はガイドファイルごとの created/updated/repaired/unchanged を報告、`--check [--json]`） |

---

## 🔭 探索

- [テーマ](https://system.atomground.com/ja/themes) (`/themes`) — ライト/ダークフィルター付きブランドテーマ82種、`npx atomsystem theme --set=<id>` で適用（`--json` は適用テーマ/ファイルを報告、`--list --json` は一覧）
- [レシピ](https://system.atomground.com/ja/recipes) (`/recipes`) — 目的別スターターレシピ13種とリアルタイム plan プレイグラウンド（React / HTML / Vue 出力）
- [コンポーネント](https://system.atomground.com/ja/components) — 登録コンポーネント52種すべてのライブプレビュー
- [ローカルスタジオガイド](https://system.atomground.com/ja/studio) — Figma ↔ Studio ↔ Code ↔ MCP ゲートウェイの流れと `doctor` チェックリスト

コントリビューター: `npm run build:figma` が Figma プラグイン（`packages/figma-plugin`）を型チェック・バンドルし、CI がすべての PR で実行します。

---

## 📄 ライセンス
MIT License © 2026 [AtomGround](https://system.atomground.com)
