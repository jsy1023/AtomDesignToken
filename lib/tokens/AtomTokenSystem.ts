import { ATOM_VERSION } from '../version';
import { ComponentTokenLayer } from './ComponentTokens';
import { PaletteTokenLayer } from './PaletteTokens';
import { ThemeTokenLayer } from './ThemeTokens';
import { TokenReferenceResolver } from './TokenReferenceResolver';
import type {
  ResolvedReferenceStep,
  StudioRegistry,
  StudioTheme,
  UnifiedTokensDocument,
} from './types';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function isUnifiedTokensDocument(val: unknown): val is UnifiedTokensDocument {
  if (!isPlainObject(val)) return false;
  const candidate = val as Partial<UnifiedTokensDocument>;
  // Nested shapes matter, not just key presence: a document whose
  // palette.color is a string would otherwise be converted into a
  // registry and a later sync/save would rewrite the malformed source
  // with baseline-like state instead of refusing the write.
  return Boolean(
    isPlainObject(candidate.palette) &&
      isPlainObject(candidate.palette.color) &&
      isPlainObject(candidate.palette.spacing) &&
      isPlainObject(candidate.palette.radius) &&
      isPlainObject(candidate.theme) &&
      isPlainObject(candidate.theme.semantic) &&
      isPlainObject(candidate.theme.presets) &&
      isPlainObject(candidate.components)
  );
}

/**
 * Sections a replacement document empties out relative to the document
 * already on disk. Shape validation alone passes a stale/partial payload
 * whose sections failed to load (`palette.color: {}`, `components: {}`),
 * and every token-save surface would then overwrite the SSOT behind a
 * success response — palette, presets, and registered components gone.
 * Deleting a whole section is not a studio operation; refuse the write.
 */
export function findEmptiedTokenSections(
  existing: UnifiedTokensDocument,
  incoming: UnifiedTokensDocument
): string[] {
  const emptied: string[] = [];
  const check = (name: string, before: unknown, after: unknown) => {
    if (
      isPlainObject(before) &&
      Object.keys(before).length > 0 &&
      (!isPlainObject(after) || Object.keys(after).length === 0)
    ) {
      emptied.push(name);
    }
  };
  for (const group of Object.keys(existing.palette ?? {})) {
    check(
      `palette.${group}`,
      (existing.palette as unknown as Record<string, unknown>)[group],
      (incoming.palette as unknown as Record<string, unknown> | undefined)?.[group]
    );
  }
  check('theme.semantic', existing.theme?.semantic, incoming.theme?.semantic);
  check('theme.presets', existing.theme?.presets, incoming.theme?.presets);
  check('components', existing.components, incoming.components);
  return emptied;
}

export function emptiedTokenSectionsMessage(sections: string[]): string {
  return `Invalid tokens document: section(s) ${sections.join(', ')} are empty but the SSOT defines them; refusing to erase them. Reload the studio and save again. tokens/tokens.json was not changed.`;
}

/**
 * Facade & Single Source of Truth (SSOT) engine managing the 3-tier object-oriented token graph:
 * Layer 1 (`palette`) <- Layer 2 (`theme`) <- Layer 3 (`components`).
 */
export class AtomTokenSystem {
  public readonly resolver: TokenReferenceResolver;
  public readonly palette: PaletteTokenLayer;
  public readonly theme: ThemeTokenLayer;
  public readonly components: ComponentTokenLayer;

  constructor(public readonly document: UnifiedTokensDocument) {
    this.resolver = new TokenReferenceResolver(document);
    this.palette = new PaletteTokenLayer(document.palette, this.resolver);
    this.theme = new ThemeTokenLayer(document.theme, this.palette, this.resolver);
    this.components = new ComponentTokenLayer(
      document.components,
      this.palette,
      this.theme,
      this.resolver
    );
  }

  static fromDocument(doc: UnifiedTokensDocument): AtomTokenSystem {
    return new AtomTokenSystem(doc);
  }

  static fromStudioRegistry(
    registry: StudioRegistry,
    options?: {
      themes?: StudioTheme[];
      baseDocument?: UnifiedTokensDocument;
    }
  ): AtomTokenSystem {
    const paletteTree = PaletteTokenLayer.fromPaletteVariables(
      registry.paletteVariables || [],
      options?.baseDocument?.palette
    );

    const paletteResolver = new TokenReferenceResolver({ palette: paletteTree });
    const tempPaletteLayer = new PaletteTokenLayer(paletteTree, paletteResolver);

    const themeTree = ThemeTokenLayer.fromStudioState({
      activeThemeId: registry.activeThemeId || 'ocean-blue',
      statusTokens: registry.statusTokens || [],
      palette: tempPaletteLayer,
      resolver: paletteResolver,
      themes: options?.themes || registry.themes,
      baseTheme: options?.baseDocument?.theme,
    });

    const fullResolver = new TokenReferenceResolver({
      palette: paletteTree,
      theme: themeTree,
    });

    const componentsTree = ComponentTokenLayer.fromStudioComponents(
      registry.components || [],
      fullResolver
    );

    const brand = registry.brand || options?.baseDocument?.brand;

    const unifiedDoc: UnifiedTokensDocument = {
      $schema: 'https://design-tokens.github.io/community-group/format/',
      registrySchema:
        registry.$schema ||
        options?.baseDocument?.registrySchema ||
        'https://system.atomground.com/schemas/studio-registry.schema.json',
      name: options?.baseDocument?.name || 'AtomDesignToken System',
      version: registry.version || options?.baseDocument?.version || ATOM_VERSION,
      updatedAt: registry.updatedAt || new Date().toISOString(),
      ...(brand ? { brand } : {}),
      // An explicit empty list means "re-registered everything" and must
      // clear the base document's exclusions, not resurrect them.
      ...(registry.excludedComponentIds !== undefined
        ? registry.excludedComponentIds.length
          ? { excludedComponentIds: [...registry.excludedComponentIds] }
          : {}
        : options?.baseDocument?.excludedComponentIds?.length
          ? { excludedComponentIds: [...options.baseDocument.excludedComponentIds] }
          : {}),
      palette: paletteTree,
      theme: themeTree,
      components: componentsTree,
    };

    return new AtomTokenSystem(unifiedDoc);
  }

  resolve(refOrPath: string): string {
    return this.resolver.resolveValue(refOrPath);
  }

  resolveChain(refOrPath: string): ResolvedReferenceStep[] {
    return this.resolver.resolveChain(refOrPath);
  }

  toDocument(): UnifiedTokensDocument {
    return this.document;
  }

  toJson(pretty = true): string {
    return JSON.stringify(this.document, null, pretty ? 2 : 0);
  }

  toRegistry(): StudioRegistry {
    const statusTokens = this.theme.toStatusTokens();
    const paletteVariables = this.palette.toPaletteVariables(statusTokens);
    const components = this.components.toStudioComponents();
    const themes = this.theme.toStudioThemes();

    return {
      $schema:
        this.document.registrySchema ||
        'https://system.atomground.com/schemas/studio-registry.schema.json',
      version: this.document.version || ATOM_VERSION,
      updatedAt: this.document.updatedAt || new Date().toISOString(),
      activeThemeId: this.theme.activeThemeId,
      statusTokens,
      paletteVariables,
      components,
      ...(themes.length > 0 ? { themes } : {}),
      ...(this.document.excludedComponentIds?.length
        ? { excludedComponentIds: [...this.document.excludedComponentIds] }
        : {}),
    };
  }
}
