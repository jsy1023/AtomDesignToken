import { describe, expect, it } from 'vitest';
import { MCP_PROMPTS, getMcpPrompt } from '../src/mcp/prompts';
import { AI_DESIGN_RULES } from '../lib/services/aiInstructions';

const ctx = {
  componentCount: 50,
  tokenCount: 169,
  themePresetCount: 82,
  activeThemeId: null,
  recipeIds: ['landing-saas', 'landing-devtool', 'landing-editorial', 'login'],
};

describe('MCP build_homepage playbook (Task 5)', () => {
  it('is listed in prompts/list definitions', () => {
    expect(MCP_PROMPTS.map((p) => p.name)).toContain('build_homepage');
  });

  it('walks recipe -> theme -> plan -> slop audit -> code -> doctor', () => {
    const { messages } = getMcpPrompt('build_homepage', { goal: 'SaaS 홈페이지' }, ctx);
    const text = messages[0].content.text;
    for (const term of [
      'list_recipes', 'get_recipe', 'landing-saas', 'landing-devtool', 'landing-editorial',
      'apply_theme', 'dryRun', 'validate_plan', 'fix_plan', 'generate_code_from_plan',
      'install_components', 'audit_project', 'slopFindings', 'run_doctor',
    ]) expect(text).toContain(term);
  });

  it('enforces section rhythm and anti-slop rules', () => {
    const text = getMcpPrompt('build_homepage', {}, ctx).messages[0].content.text;
    for (const term of [
      'exactly one h1', 'Heading', 'Text', 'Media', 'Section', 'Split', 'Footer',
      'gradient', 'glow', 'hover lift', 'Card inside Card', '3-column',
      'badge', 'cliché',
    ]) expect(text.toLowerCase()).toContain(term.toLowerCase());
  });

  it('honours an explicit recipeId and rejects a bad format', () => {
    const text = getMcpPrompt('build_homepage', { recipeId: 'landing-editorial', format: 'vue' }, ctx)
      .messages[0].content.text;
    expect(text).toContain('"landing-editorial"');
    expect(text).toContain('"vue"');
    expect(() => getMcpPrompt('build_homepage', { format: 'svelte' }, ctx)).toThrow(/format/);
  });
});

describe('aiInstructions anti-slop homepage rules (Task 5)', () => {
  it('design rules ban slop patterns and fix homepage structure', () => {
    const rules = AI_DESIGN_RULES.join('\n').toLowerCase();
    for (const term of [
      'gradient', 'glow', 'hover lift', 'card inside card', '3-column',
      'exactly one h1', 'landing-saas', 'slop',
    ]) expect(rules).toContain(term);
  });
});
