import { NAVIGATION_DEPTH, DOCS_EXTRA_LINKS } from './navigation';
import { SEARCH_BLOCKS, SEARCH_COMPONENTS, SEARCH_THEMES, SEARCH_TOKENS } from './siteSearchIndex';
import { RECIPES } from '../services/recipes';

export type SiteSearchGroup = 'docs' | 'components' | 'tokens' | 'blocks' | 'recipes' | 'themes';

export interface SiteSearchEntry {
  id: string;
  label: string;
  group: string;
  keywords: string;
  href: string;
}

/**
 * Every searchable destination on the site for the header Cmd+K palette:
 * docs pages, all registered components, tokens, blocks, recipes and
 * themes. Group labels are passed in so the caller owns localization;
 * entry labels come from the registry data itself.
 */
export function buildSiteSearchEntries(
  groupLabels: Record<SiteSearchGroup, string>,
): SiteSearchEntry[] {
  const entries: SiteSearchEntry[] = [];
  const seenHrefs = new Set<string>();

  for (const item of [...NAVIGATION_DEPTH.flatMap((g) => g.items), ...DOCS_EXTRA_LINKS]) {
    if (seenHrefs.has(item.href)) continue;
    seenHrefs.add(item.href);
    entries.push({
      id: `doc:${item.href}`,
      label: item.title,
      group: groupLabels.docs,
      keywords: `${item.href} ${item.description}`,
      href: item.href,
    });
  }

  for (const component of SEARCH_COMPONENTS) {
    entries.push({
      id: `component:${component.id}`,
      label: component.name,
      group: groupLabels.components,
      keywords: `${component.id} npx atomsystem add ${component.id}`,
      href: `/components/${component.id}`,
    });
  }

  for (const token of SEARCH_TOKENS) {
    entries.push({
      id: `token:${token}`,
      label: token,
      group: groupLabels.tokens,
      keywords: `var(${token})`,
      href: `/tokens?q=${encodeURIComponent(token)}`,
    });
  }

  for (const block of SEARCH_BLOCKS) {
    entries.push({
      id: `block:${block.id}`,
      label: block.title,
      group: groupLabels.blocks,
      keywords: `${block.id} ${block.englishTitle}`,
      href: `/blocks/${block.id}`,
    });
  }

  for (const recipe of RECIPES) {
    entries.push({
      id: `recipe:${recipe.id}`,
      label: recipe.title,
      group: groupLabels.recipes,
      keywords: `${recipe.id} ${recipe.goal} ${recipe.aliases.join(' ')}`,
      href: `/recipes?q=${encodeURIComponent(recipe.id)}`,
    });
  }

  for (const theme of SEARCH_THEMES) {
    entries.push({
      id: `theme:${theme.id}`,
      label: theme.name,
      group: groupLabels.themes,
      keywords: `${theme.id} ${theme.category} npx atomsystem theme --set=${theme.id}`,
      href: `/themes?q=${encodeURIComponent(theme.id)}`,
    });
  }

  return entries;
}
