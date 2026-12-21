import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const COMMANDS = [
  'init', 'add', 'recipe', 'list', 'studio', 'refactor', 'build:tokens',
  'manifest', 'plan', 'tokens', 'bundle', 'instructions', 'mcp', 'doctor', 'ci', 'check',
];
const READMES = ['README.md', 'README.ko.md', 'README.ja.md'];
// Sprint 4 surface: MCP execution tools + workflow prompts and the
// refactor --suggest flag must be documented in every language.
const SPRINT4_TERMS = [
  'apply_theme', 'install_components', 'run_doctor', 'dryRun',
  'record_judgment', 'get_feedback_report',
  'build_screen_from_recipe', 'build_homepage', 'audit_and_fix_hardcoding', 'switch_project_theme',
  'prompts/list', 'prompts/get', 'refactor --suggest', 'Delta-E',
];

describe('README command sync (en/ko/ja)', () => {
  for (const file of READMES) {
    it(`${file} documents every CLI command`, () => {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      for (const cmd of COMMANDS) {
        expect(text, `${file} missing: atomsystem ${cmd}`).toContain(`atomsystem ${cmd}`);
      }
    });

    it(`${file} documents the MCP v2 tools/prompts and refactor --suggest`, () => {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      for (const term of SPRINT4_TERMS) {
        expect(text, `${file} missing: ${term}`).toContain(term);
      }
    });

    it(`${file} documents build:figma and links themes/recipes`, () => {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      for (const term of ['build:figma', '/themes', '/recipes', 'doctor', 'ci init']) {
        expect(text, `${file} missing: ${term}`).toContain(term);
      }
    });
  }
});
