'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { THEME_STORAGE_KEY, useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import {
  ComponentInteractiveStatus,
  ComponentTypeSpec,
  ComponentVariable,
  getComponentStatusProperties,
  getComponentTypes,
  INITIAL_PALETTE_VARIABLES,
  INITIAL_SEMANTIC_STATUS_TOKENS,
  INITIAL_STUDIO_COMPONENTS,
  PaletteVariable,
  resolveStudioComponentId,
  SemanticStatusToken,
  StudioComponentDefinition,
  StudioRegistry,
} from '@/lib/data/studioData';
import { INITIAL_STUDIO_THEMES, StudioTheme, studioThemeToThemeConfig } from '@/lib/data/themeData';
import { applyThemeToDOM, canApplyInitialStudioTheme, injectWebfontLink } from '@/lib/services/themeEngine';
import {
  exportStudioCustomComponentStyles,
  exportStudioToCSS,
  exportStudioToTokensJson,
} from '@/lib/services/studioEngine';
import {
  ComponentCatalogService,
  LegacyMigrationFix,
  LocalComponentInfo,
  PaletteColorFamilyItem,
  PaletteRepository,
  StudioPersistenceClient,
} from '@/lib/services/studioStore';
import { emitStudioRegistryUpdated } from '@/lib/hooks/useStudioRegistry';
import { isSaveShortcut, isStudioDirty, snapshotStudioEditableState } from '@/lib/services/studioDirty';
import {
  auditPaletteTokens,
  emptyPaletteHistory,
  isRedoShortcut,
  isUndoShortcut,
  normalizeHex,
  pushPaletteHistory,
  redoPaletteHistory,
  undoPaletteHistory,
  type ComponentBindingSite,
  type PaletteHistoryState,
  type PaletteTokenAudit,
  type PaletteUsageFilter,
} from '@/lib/services/paletteWorkbench';
import { ATOM_VERSION } from '@/lib/version';

export type StudioTab = 'components' | 'themes' | 'palette' | 'preview' | 'brand' | 'gateway';
export type PaletteCategoryFilter = 'all' | 'status' | 'color' | 'size' | 'radius' | 'typography';
export type OnboardingStep = 1 | 2 | 3 | 4;
export type OnboardingProjectMode = 'existing' | 'new' | null;
export interface StudioExternalChange {
  files: string[];
  at: string;
}

interface StudioContextValue {
  locale: string;
  t: ReturnType<typeof useTranslations>;
  activeTab: StudioTab;
  handleSelectTab: (tab: StudioTab) => void;

  // Environment / persistence status
  isLocalHost: boolean | null;
  setIsLocalHost: React.Dispatch<React.SetStateAction<boolean | null>>;
  hostname: string;
  copiedCli: boolean;
  copyStudioCommand: () => void;
  isSaving: boolean;
  saveSuccess: boolean;
  statusMessage: string | null;
  setStatusMessage: React.Dispatch<React.SetStateAction<string | null>>;
  /** Resolves true only when the save actually landed; callers must not show "saved"/advance on false. */
  handleSaveToProject: (brandOverride?: { name: string; slogan?: string; logoUrl?: string | null; logoHeight?: number }) => Promise<boolean>;
  handleResetAll: () => void;
  /** Any unsaved edit across themes/palette/tokens/components/brand. */
  isDirty: boolean;
  /** SSOT files changed on disk outside the studio (never auto-applied). */
  externalChange: StudioExternalChange | null;
  reloadExternalChanges: () => Promise<void>;
  dismissExternalChange: () => void;

  // Themes
  themes: StudioTheme[];
  selectedThemeId: string;
  savedThemeId: string;
  hasUnsavedThemeEdits: boolean;
  handleSelectTheme: (themeId: string) => void;
  handleCreateTheme: (newTheme: StudioTheme) => void;
  handleUpdateTheme: (updated: StudioTheme) => void;
  handleDeleteTheme: (themeId: string) => void;
  handleToggleThemeMode: () => void;

  // Registry core state
  statusTokens: SemanticStatusToken[];
  paletteVariables: PaletteVariable[];
  components: StudioComponentDefinition[];
  filteredComponents: StudioComponentDefinition[];
  /** Local components auto-discovered in the project (registered or excluded). */
  localComponents: LocalComponentInfo[];
  handleToggleLocalComponent: (id: string, registered: boolean) => Promise<void>;
  /** Project this studio edits (package.json name + folder), null on web. */
  projectInfo: { name: string; folder: string } | null;
  /** Legacy spellings auto-matched on load, awaiting file persistence. */
  migrationFixes: LegacyMigrationFix[];
  handleFixLegacy: () => Promise<void>;
  currentComponent: StudioComponentDefinition;
  currentVariable: ComponentVariable;
  currentTypes: ComponentTypeSpec[];
  currentType: ComponentTypeSpec;
  currentStatusProps: ReturnType<typeof getComponentStatusProperties>;

  // Component selection & filters
  selectedComponentId: string;
  selectedVariableId: string;
  selectedTypeId: string;
  setSelectedTypeId: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  categoryFilter: string;
  setCategoryFilter: React.Dispatch<React.SetStateAction<string>>;
  handleSelectComponent: (compId: string) => void;
  handleSelectVariable: (varId: string) => void;
  /** Jump from a token usage site to that component + variable. */
  handleJumpToComponent: (compId: string, varId?: string) => void;

  // Stage interaction controls
  stageStatuses: Record<string, ComponentInteractiveStatus>;
  setStageStatuses: React.Dispatch<React.SetStateAction<Record<string, ComponentInteractiveStatus>>>;
  stageVariables: Record<string, string>;
  setStageVariables: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  stageSizes: Record<string, 'sm' | 'md' | 'lg'>;
  setStageSizes: React.Dispatch<React.SetStateAction<Record<string, 'sm' | 'md' | 'lg'>>>;
  stageIconSlots: Record<string, 'none' | 'left' | 'right' | 'icon-only'>;
  setStageIconSlots: React.Dispatch<React.SetStateAction<Record<string, 'none' | 'left' | 'right' | 'icon-only'>>>;
  inspectorStatusTab: ComponentInteractiveStatus | 'all';
  handleSelectInspectorStatus: (st: ComponentInteractiveStatus | 'all') => void;
  codeSnippetLang: 'react' | 'html' | 'vue';
  setCodeSnippetLang: React.Dispatch<React.SetStateAction<'react' | 'html' | 'vue'>>;
  copiedVarCode: string | null;
  handleCopyCode: (code: string, varId: string) => void;

  // Mutations
  getPaletteValue: (paletteId: string) => string;
  handleUpdateBinding: (propertyKey: string, newPaletteId: string) => void;
  handleApplyVariableBindings: (
    updatesByVarId: Record<string, Record<string, string>>,
    typeId?: string
  ) => void;
  handleCreateType: (draft: { id: string; name: string; description: string; whenToUse: string }) => void;
  handleDeleteType: (typeId: string) => void;
  handleSetThemeComponentType: (componentId: string, typeId: string) => void;
  handleCreateVariable: (draft: { id: string; name: string; description: string }) => void;
  handleCreatePalette: (draft: {
    id: string;
    name: string;
    category: PaletteVariable['category'];
    value: string;
    description: string;
    family: string;
  }) => void;
  handleSaveEditPalette: (tokenId: string, patch: { name: string; value: string; description: string }) => void;
  /** Immediate inline edit (inspector / table rows); coalesces rapid edits into one undo step. */
  handleInlineUpdatePalette: (
    tokenId: string,
    patch: { name?: string; value?: string; description?: string }
  ) => void;
  handleDeletePalette: (palId: string) => void;
  /** Move every binding/reference to a replacement token, then delete. Not undoable. */
  handleReplaceAndDeletePalette: (tokenId: string, replacementId: string) => void;
  /** Apply a regenerated 50-900 family scale as one undoable edit. */
  handleApplyPaletteScale: (scaleTokens: PaletteVariable[]) => void;
  canUndoPalette: boolean;
  canRedoPalette: boolean;
  undoPaletteEdit: () => void;
  redoPaletteEdit: () => void;
  handleAddPaletteScale: (newTokens: PaletteVariable[], family: string) => void;
  handleUpdateFontToken: (tokenId: string, value: string, cdnUrl?: string) => void;
  handleSubmittedComponent: (result: {
    component: StudioComponentDefinition;
    registry: StudioRegistry;
    filesWritten: string[];
    specErrors?: Array<{ file: string; errors: string[] }>;
    templateErrors?: string[];
  }) => void;
  handleImportedProject: (result: {
    registry: StudioRegistry;
    importedComponents: string[];
    filesWritten: string[];
    specErrors?: Array<{ file: string; errors: string[] }>;
    templateErrors?: string[];
  }) => void;

  // Palette filter & view state
  paletteCategoryFilter: PaletteCategoryFilter;
  setPaletteCategoryFilter: React.Dispatch<React.SetStateAction<PaletteCategoryFilter>>;
  colorFamilyFilter: string;
  setColorFamilyFilter: React.Dispatch<React.SetStateAction<string>>;
  paletteSearchQuery: string;
  setPaletteSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  displayedPalettes: PaletteVariable[];
  dynamicFamilyKeys: string[];
  colorFamilies: PaletteColorFamilyItem[];
  copiedPaletteId: string | null;
  handleCopyPalette: (id: string) => void;
  /** Token open in the right-side inspector drawer (null = closed). */
  selectedPaletteId: string | null;
  setSelectedPaletteId: React.Dispatch<React.SetStateAction<string | null>>;
  paletteUsageFilter: PaletteUsageFilter;
  setPaletteUsageFilter: React.Dispatch<React.SetStateAction<PaletteUsageFilter>>;
  /** Per-token usage/contrast audit (local bindings merged with the local API when available). */
  paletteAudits: Map<string, PaletteTokenAudit>;
  paletteAuditCounts: { all: number; used: number; unused: number; contrast: number };
  tokenUsageSource: 'api' | 'local';

  // Modals state
  isAddTypeOpen: boolean;
  setIsAddTypeOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isAddVariableOpen: boolean;
  setIsAddVariableOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isAddPaletteOpen: boolean;
  setIsAddPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isPaletteGeneratorOpen: boolean;
  setIsPaletteGeneratorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSubmitComponentOpen: boolean;
  setIsSubmitComponentOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isImportProjectOpen: boolean;
  setIsImportProjectOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isTokenEditorOpen: boolean;
  setIsTokenEditorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editingPalette: PaletteVariable | null;
  setEditingPalette: React.Dispatch<React.SetStateAction<PaletteVariable | null>>;

  // Guided Onboarding Wizard
  isOnboarding: boolean;
  onboardingStep: OnboardingStep;
  setOnboardingStep: React.Dispatch<React.SetStateAction<OnboardingStep>>;
  onboardingMode: OnboardingProjectMode;
  setOnboardingMode: React.Dispatch<React.SetStateAction<OnboardingProjectMode>>;
  startOnboarding: () => void;
  completeOnboarding: (brandOverride?: { name: string }) => Promise<void>;
  exitOnboarding: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

function extractComponentFromPath(pathname: string | null): string {
  if (!pathname) return '';
  const match = pathname.match(/\/studio\/components\/([^/?#]+)/);
  return match ? resolveStudioComponentId(decodeURIComponent(match[1])) : '';
}

function resolveTabFromRoute(pathname: string | null, urlTab: string | null): StudioTab {
  if (pathname?.endsWith('/studio/themes')) return 'themes';
  if (pathname?.endsWith('/studio/palette')) return 'palette';
  if (pathname?.endsWith('/studio/code')) return 'preview';
  if (pathname?.endsWith('/studio/brand')) return 'brand';
  if (pathname?.endsWith('/studio/gateway')) return 'gateway';
  if (pathname?.includes('/studio/components')) return 'components';
  if (
    urlTab === 'themes' ||
    urlTab === 'palette' ||
    urlTab === 'preview' ||
    urlTab === 'components' ||
    urlTab === 'brand' ||
    urlTab === 'gateway'
  ) {
    return urlTab;
  }
  return 'components';
}

const TAB_TO_ROUTE: Record<StudioTab, string> = {
  components: '/studio/components',
  themes: '/studio/themes',
  palette: '/studio/palette',
  preview: '/studio/code',
  brand: '/studio/brand',
  gateway: '/studio/gateway',
};

function mergeWithCuratedThemes(incoming: StudioTheme[]): StudioTheme[] {
  const seen = new Set(incoming.map((t) => t.id));
  return [
    ...incoming,
    ...INITIAL_STUDIO_THEMES.filter((t) => !seen.has(t.id)),
  ];
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const t = useTranslations('studioPage');
  const { theme, resetTheme, applyFullTheme, updateFontFamily, brandConfig } = useThemeEditor();

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const urlTab = searchParams.get('tab');
  const urlComponent = searchParams.get('component');
  const urlVariable = searchParams.get('variable');
  const urlTheme = searchParams.get('theme');
  const pathComponent = extractComponentFromPath(pathname);
  const resolvedUrlComp = pathComponent || (urlComponent ? resolveStudioComponentId(urlComponent) : '');

  const activeTab = useMemo(() => resolveTabFromRoute(pathname, urlTab), [pathname, urlTab]);

  // Themes & Core Registry State
  const [themes, setThemes] = useState<StudioTheme[]>(INITIAL_STUDIO_THEMES);
  const [selectedThemeId, setSelectedThemeId] = useState<string>(() =>
    urlTheme && INITIAL_STUDIO_THEMES.some((th) => th.id === urlTheme) ? urlTheme : 'ocean-blue'
  );
  const [savedThemeId, setSavedThemeId] = useState<string>('ocean-blue');
  const [hasUnsavedThemeEdits, setHasUnsavedThemeEdits] = useState<boolean>(false);
  const [statusTokens, setStatusTokens] = useState<SemanticStatusToken[]>(INITIAL_SEMANTIC_STATUS_TOKENS);
  const [paletteVariables, setPaletteVariables] = useState<PaletteVariable[]>(INITIAL_PALETTE_VARIABLES);
  const [components, setComponents] = useState<StudioComponentDefinition[]>(INITIAL_STUDIO_COMPONENTS);
  const [localComponents, setLocalComponents] = useState<LocalComponentInfo[]>([]);
  const [projectInfo, setProjectInfo] = useState<{ name: string; folder: string } | null>(null);
  const [migrationFixes, setMigrationFixes] = useState<LegacyMigrationFix[]>([]);

  const [selectedComponentId, setSelectedComponentId] = useState<string>(() =>
    resolvedUrlComp && INITIAL_STUDIO_COMPONENTS.some((c) => c.id === resolvedUrlComp)
      ? resolvedUrlComp
      : 'button'
  );
  const [selectedVariableId, setSelectedVariableId] = useState<string>(() => {
    const comp =
      INITIAL_STUDIO_COMPONENTS.find((c) => c.id === (resolvedUrlComp || 'button')) ||
      INITIAL_STUDIO_COMPONENTS[0];
    if (urlVariable && comp.variables.some((v) => v.id === urlVariable)) {
      return urlVariable;
    }
    return comp.variables[0]?.id || 'primary';
  });
  const [selectedTypeId, setSelectedTypeId] = useState<string>(
    () => getComponentTypes(resolvedUrlComp || 'button')[0]?.id || 'solid'
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paletteCategoryFilter, setPaletteCategoryFilter] =
    useState<PaletteCategoryFilter>('status');
  const [colorFamilyFilter, setColorFamilyFilter] = useState('all');
  const [paletteSearchQuery, setPaletteSearchQuery] = useState('');
  const [copiedPaletteId, setCopiedPaletteId] = useState<string | null>(null);
  const [selectedPaletteId, setSelectedPaletteId] = useState<string | null>(null);
  const [paletteUsageFilter, setPaletteUsageFilter] = useState<PaletteUsageFilter>('all');
  const [paletteHistory, setPaletteHistory] = useState<PaletteHistoryState>(emptyPaletteHistory);
  const [remoteTokenUsage, setRemoteTokenUsage] = useState<{
    sites: Map<string, ComponentBindingSite[]>;
    usedIds: Set<string>;
  } | null>(null);
  const paletteVariablesRef = useRef(paletteVariables);
  paletteVariablesRef.current = paletteVariables;
  const paletteHistoryRef = useRef(paletteHistory);
  paletteHistoryRef.current = paletteHistory;
  const lastPaletteEditRef = useRef<{ key: string; at: number } | null>(null);

  // Modals
  const [isAddTypeOpen, setIsAddTypeOpen] = useState(false);
  const [isAddVariableOpen, setIsAddVariableOpen] = useState(false);
  const [isAddPaletteOpen, setIsAddPaletteOpen] = useState(false);
  const [isPaletteGeneratorOpen, setIsPaletteGeneratorOpen] = useState(false);
  const [isSubmitComponentOpen, setIsSubmitComponentOpen] = useState(false);
  const [isImportProjectOpen, setIsImportProjectOpen] = useState(false);
  const [isTokenEditorOpen, setIsTokenEditorOpen] = useState(false);
  const [editingPalette, setEditingPalette] = useState<PaletteVariable | null>(null);

  // Interactive Stage Controls
  const [stageStatuses, setStageStatuses] = useState<Record<string, ComponentInteractiveStatus>>({});
  const [inspectorStatusTab, setInspectorStatusTab] =
    useState<ComponentInteractiveStatus | 'all'>('default');
  const [stageVariables, setStageVariables] = useState<Record<string, string>>({});
  const [stageSizes, setStageSizes] = useState<Record<string, 'sm' | 'md' | 'lg'>>({});
  const [stageIconSlots, setStageIconSlots] = useState<
    Record<string, 'none' | 'left' | 'right' | 'icon-only'>
  >({});
  const [codeSnippetLang, setCodeSnippetLang] = useState<'react' | 'html' | 'vue'>('react');
  const [copiedVarCode, setCopiedVarCode] = useState<string | null>(null);

  // Status & Environment Guard
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [baselineSnapshot, setBaselineSnapshot] = useState<string | null>(null);
  const [captureBaseline, setCaptureBaseline] = useState(false);
  const [externalChange, setExternalChange] = useState<StudioExternalChange | null>(null);
  const [studioApiAvailable, setStudioApiAvailable] = useState(false);
  const [isLocalHost, setIsLocalHost] = useState<boolean | null>(null);
  const [hostname, setHostname] = useState('');
  const [copiedCli, setCopiedCli] = useState(false);

  // Guided Onboarding Wizard
  const [isOnboarding, setIsOnboarding] = useState<boolean>(() => searchParams.get('onboarding') === '1');
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>(1);
  const [onboardingMode, setOnboardingMode] = useState<OnboardingProjectMode>(null);

  useEffect(() => {
    if (searchParams.get('onboarding') === '1') {
      setIsOnboarding(true);
    }
  }, [searchParams]);

  const currentSnapshot = useMemo(
    () =>
      snapshotStudioEditableState({
        themes,
        selectedThemeId,
        statusTokens,
        paletteVariables,
        components,
        brandConfig,
      }),
    [themes, selectedThemeId, statusTokens, paletteVariables, components, brandConfig]
  );
  const isDirty = isStudioDirty(baselineSnapshot, currentSnapshot);

  // Baseline is captured on the render after load/save/reload settles,
  // so it reflects exactly what is on disk.
  useEffect(() => {
    if (!captureBaseline) return;
    setBaselineSnapshot(currentSnapshot);
    setCaptureBaseline(false);
  }, [captureBaseline, currentSnapshot]);

  const startOnboarding = useCallback(() => {
    setOnboardingStep(1);
    setIsOnboarding(true);
  }, []);

  const exitOnboarding = useCallback(() => {
    setIsOnboarding(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('onboarding');
    const query = params.toString();
    const targetPath = pathname && pathname !== '/' ? pathname : '/studio/components';
    router.replace(query ? `${targetPath}?${query}` : targetPath);
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      setHostname(host);
      setIsLocalHost(
        host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.endsWith('.local')
      );
    }
  }, []);

  // Sync URL query params -> state (back/forward)
  useEffect(() => {
    if (resolvedUrlComp && components.some((c) => c.id === resolvedUrlComp)) {
      setSelectedComponentId((prev) => (prev !== resolvedUrlComp ? resolvedUrlComp : prev));
    }
    if (urlVariable) {
      setSelectedVariableId((prev) => (prev !== urlVariable ? urlVariable : prev));
    }
    if (urlTheme && themes.some((th) => th.id === urlTheme)) {
      setSelectedThemeId((prev) => {
        if (prev !== urlTheme) {
          const targetTheme = themes.find((th) => th.id === urlTheme);
          if (targetTheme) {
            const cfg = studioThemeToThemeConfig(targetTheme, paletteVariables);
            applyThemeToDOM(cfg);
            applyFullTheme(cfg);
          }
          return urlTheme;
        }
        return prev;
      });
    }
  }, [resolvedUrlComp, urlVariable, urlTheme, components, themes, paletteVariables, applyFullTheme]);

  // Initial mount: apply active theme + hydrate live SSOT project registry
  useEffect(() => {
    const initial = themes.find((th) => th.id === selectedThemeId);
    if (initial) {
      // 새로고침·재진입 시 기본 테마 자동 적용이 사용자가 토글로 저장한
      // 색상 모드를 덮지 않게 한다 (URL 명시 테마는 그대로 적용).
      let savedBgPrimary: string | null = null;
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        savedBgPrimary = saved ? (JSON.parse(saved)?.color?.bgPrimary ?? null) : null;
      } catch {
        savedBgPrimary = null;
      }
      if (canApplyInitialStudioTheme(savedBgPrimary, initial.mode, Boolean(urlTheme))) {
        const cfg = studioThemeToThemeConfig(initial, paletteVariables);
        applyThemeToDOM(cfg);
        applyFullTheme(cfg);
      }
    }

    let cancelled = false;
    StudioPersistenceClient.loadRegistry().then((data) => {
      if (cancelled) return;
      if (data?.registry) setStudioApiAvailable(true);
      if (Array.isArray(data?.localComponents)) setLocalComponents(data.localComponents);
      if (data?.project) setProjectInfo(data.project);
      if (Array.isArray(data?.migrationFixes)) setMigrationFixes(data.migrationFixes);
      if (!data?.registry) return;
      const reg = data.registry;
      if (Array.isArray(reg.themes) && reg.themes.length > 0) {
        setThemes(mergeWithCuratedThemes(reg.themes));
      }
      if (reg.activeThemeId) {
        setSavedThemeId(reg.activeThemeId);
        if (!urlTheme) {
          setSelectedThemeId(reg.activeThemeId);
        }
      }
      if (Array.isArray(reg.statusTokens) && reg.statusTokens.length > 0) {
        setStatusTokens(reg.statusTokens);
      }
      if (Array.isArray(reg.paletteVariables) && reg.paletteVariables.length > 0) {
        setPaletteVariables(reg.paletteVariables);
      }
      if (Array.isArray(reg.components) && reg.components.length > 0) {
        setComponents(reg.components);
        if (resolvedUrlComp) {
          const matched = reg.components.find((c) => c.id === resolvedUrlComp);
          if (matched) {
            setSelectedComponentId(matched.id);
            const tList = getComponentTypes(matched.id, matched.types);
            setSelectedTypeId(tList[0]?.id || 'standard');
            if (!urlVariable || !matched.variables.some((v) => v.id === urlVariable)) {
              setSelectedVariableId(matched.variables[0]?.id || 'default');
            }
          }
        }
      }
    }).finally(() => {
      // Baseline = state as loaded from disk (or built-in defaults
      // when no local API answered), captured on the next render.
      if (!cancelled) setCaptureBaseline(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronize Webfont CDN & CSS font-family variables
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sansToken = paletteVariables.find((p) => p.id === '--atom-font-sans');
    const monoToken = paletteVariables.find((p) => p.id === '--atom-font-mono');

    if (sansToken) {
      injectWebfontLink(sansToken.cdnUrl, 'atom-studio-font-sans-cdn');
      document.documentElement.style.setProperty('--atom-font-sans', sansToken.value);
      document.documentElement.style.setProperty('--font-sans', sansToken.value);
      if (sansToken.value && theme?.typography?.fontFamily !== sansToken.value) {
        updateFontFamily(sansToken.value);
      }
    }

    if (monoToken) {
      injectWebfontLink(monoToken.cdnUrl, 'atom-studio-font-mono-cdn');
      document.documentElement.style.setProperty('--atom-font-mono', monoToken.value);
      document.documentElement.style.setProperty('--font-mono', monoToken.value);
    }
  }, [paletteVariables, theme?.typography?.fontFamily, updateFontFamily]);

  const updateUrl = useCallback(
    (newTab?: StudioTab, newComponent?: string, newVariable?: string, newTheme?: string) => {
      const targetTab = newTab !== undefined ? newTab : activeTab;
      const compId = newComponent !== undefined ? newComponent : selectedComponentId;
      const varId = newVariable !== undefined ? newVariable : selectedVariableId;
      const themeId = newTheme !== undefined ? newTheme : selectedThemeId;

      const targetRoute =
        targetTab === 'components'
          ? `/studio/components/${encodeURIComponent(compId || 'button')}`
          : TAB_TO_ROUTE[targetTab] || '/studio';

      const params = new URLSearchParams();
      if (targetTab === 'components' && varId) {
        params.set('variable', varId);
      }
      if (themeId && themeId !== 'ocean-blue') {
        params.set('theme', themeId);
      }

      const qs = params.toString();
      const targetUrl = qs ? `${targetRoute}?${qs}` : targetRoute;
      if (targetTab !== activeTab || newComponent !== undefined) {
        router.push(targetUrl, { scroll: false });
      } else {
        router.replace(targetUrl, { scroll: false });
      }
    },
    [activeTab, router, selectedComponentId, selectedThemeId, selectedVariableId]
  );

  const handleSelectTab = useCallback(
    (tab: StudioTab) => {
      updateUrl(tab, selectedComponentId, selectedVariableId, selectedThemeId);
    },
    [selectedComponentId, selectedThemeId, selectedVariableId, updateUrl]
  );

  const handleSelectComponent = useCallback(
    (compId: string) => {
      const comp = components.find((c) => c.id === compId);
      const firstVarId = comp?.variables[0]?.id || 'default';
      const firstTypeId = getComponentTypes(compId, comp?.types)[0]?.id || 'solid';
      setSelectedComponentId(compId);
      setSelectedVariableId(firstVarId);
      setSelectedTypeId(firstTypeId);
      updateUrl('components', compId, firstVarId, selectedThemeId);
    },
    [components, selectedThemeId, updateUrl]
  );

  const handleJumpToComponent = useCallback(
    (compId: string, varId?: string) => {
      const comp = components.find((c) => c.id === compId);
      if (!comp) return;
      const targetVar =
        varId && comp.variables.some((v) => v.id === varId)
          ? varId
          : comp.variables[0]?.id || 'default';
      setSelectedComponentId(compId);
      setSelectedVariableId(targetVar);
      setSelectedTypeId(getComponentTypes(compId, comp.types)[0]?.id || 'solid');
      updateUrl('components', compId, targetVar, selectedThemeId);
    },
    [components, selectedThemeId, updateUrl]
  );

  const handleToggleLocalComponent = useCallback(
    async (id: string, registered: boolean) => {
      try {
        const data = await StudioPersistenceClient.toggleLocalComponent(id, registered);
        if (data.registry?.components) setComponents(data.registry.components);
        if (Array.isArray(data.localComponents)) setLocalComponents(data.localComponents);
        if (!registered && selectedComponentId === id) setSelectedComponentId('button');
        setStatusMessage(
          registered ? t('localComponentRegistered') : t('localComponentUnregistered')
        );
      } catch (err) {
        setStatusMessage(err instanceof Error ? err.message : String(err));
      }
    },
    [selectedComponentId, t]
  );

  const handleFixLegacy = useCallback(async () => {
    try {
      await StudioPersistenceClient.fixLegacy();
      setMigrationFixes([]);
      setStatusMessage(t('legacyFixDone'));
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : String(err));
    }
  }, [t]);

  const handleSelectVariable = useCallback(
    (varId: string) => {
      setSelectedVariableId(varId);
      updateUrl('components', selectedComponentId, varId, selectedThemeId);
    },
    [selectedComponentId, selectedThemeId, updateUrl]
  );

  const handleSelectTheme = useCallback(
    (themeId: string) => {
      setSelectedThemeId(themeId);
      const targetTheme = themes.find((th) => th.id === themeId);
      if (targetTheme) {
        const cfg = studioThemeToThemeConfig(targetTheme, paletteVariables);
        applyThemeToDOM(cfg);
        applyFullTheme(cfg);
      }
      updateUrl(activeTab, selectedComponentId, selectedVariableId, themeId);
    },
    [
      activeTab,
      applyFullTheme,
      paletteVariables,
      selectedComponentId,
      selectedVariableId,
      themes,
      updateUrl,
    ]
  );

  const handleCreateTheme = (newTheme: StudioTheme) => {
    setThemes((prev) => [...prev, newTheme]);
    // Preview the new theme immediately. handleSelectTheme cannot do
    // this: it looks the theme up in the not-yet-updated themes state.
    setSelectedThemeId(newTheme.id);
    setHasUnsavedThemeEdits(true);
    const cfg = studioThemeToThemeConfig(newTheme, paletteVariables);
    applyThemeToDOM(cfg);
    applyFullTheme(cfg);
    updateUrl(activeTab, selectedComponentId, selectedVariableId, newTheme.id);
  };

  const handleUpdateTheme = (updated: StudioTheme) => {
    setThemes((prev) => prev.map((th) => (th.id === updated.id ? updated : th)));
    setHasUnsavedThemeEdits(true);
    if (selectedThemeId === updated.id) {
      const cfg = studioThemeToThemeConfig(updated, paletteVariables);
      applyThemeToDOM(cfg);
      applyFullTheme(cfg);
    }
  };

  const handleDeleteTheme = (themeId: string) => {
    if (themes.length <= 1) return;
    setThemes((prev) => prev.filter((th) => th.id !== themeId));
    if (selectedThemeId === themeId) {
      const remaining = themes.filter((th) => th.id !== themeId);
      handleSelectTheme(remaining[0].id);
    }
  };

  const handleToggleThemeMode = () => {
    const cur = themes.find((th) => th.id === selectedThemeId);
    if (!cur) return;
    const targetMode = cur.mode === 'dark' ? 'light' : 'dark';
    const opp = themes.find((th) => th.mode === targetMode);
    if (opp) handleSelectTheme(opp.id);
  };

  const currentComponent =
    components.find((c) => c.id === selectedComponentId) || components[0];
  const currentVariable =
    currentComponent.variables.find((v) => v.id === selectedVariableId) ||
    currentComponent.variables[0];
  const currentTypes = getComponentTypes(currentComponent.id, currentComponent.types);
  const currentType =
    currentTypes.find((tp) => tp.id === selectedTypeId) || currentTypes[0];
  const currentStatusProps = getComponentStatusProperties(
    currentComponent.id,
    inspectorStatusTab,
    currentComponent.properties
  );

  const handleSelectInspectorStatus = (st: ComponentInteractiveStatus | 'all') => {
    setInspectorStatusTab(st);
    if (st !== 'all') {
      setStageStatuses((prev) => ({ ...prev, [currentVariable.id]: st }));
    }
  };

  const getPaletteValue = useCallback(
    (paletteId: string): string => {
      const activeTheme = themes.find((th) => th.id === selectedThemeId);
      return PaletteRepository.resolveValue(paletteVariables, paletteId, activeTheme);
    },
    [paletteVariables, selectedThemeId, themes]
  );

  const handleUpdateBinding = (propertyKey: string, newPaletteId: string) => {
    setComponents((prev) =>
      ComponentCatalogService.updateTokenBinding(
        prev,
        currentComponent.id,
        currentVariable.id,
        propertyKey,
        newPaletteId,
        currentType?.id
      )
    );
  };

  const handleApplyVariableBindings = useCallback(
    (updatesByVarId: Record<string, Record<string, string>>, typeId?: string) => {
      const targetTypeId = typeId || currentType?.id;
      setComponents((prev) => {
        let next = prev;
        for (const [varId, propUpdates] of Object.entries(updatesByVarId)) {
          for (const [propertyKey, newPaletteId] of Object.entries(propUpdates)) {
            next = ComponentCatalogService.updateTokenBinding(
              next,
              currentComponent.id,
              varId,
              propertyKey,
              newPaletteId,
              targetTypeId
            );
          }
        }
        return next;
      });
    },
    [currentComponent.id, currentType?.id]
  );

  const handleCreateType = (draft: {
    id: string;
    name: string;
    description: string;
    whenToUse: string;
  }) => {
    const res = ComponentCatalogService.createType(components, currentComponent.id, draft);
    if (!res) return;
    setComponents(res.components);
    setSelectedTypeId(res.createdType.id);
    setIsAddTypeOpen(false);
    setTimeout(() => {
      document
        .getElementById(`live-stage-type-${res.createdType.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  const handleDeleteType = (typeId: string) => {
    setComponents((prev) =>
      ComponentCatalogService.deleteType(prev, currentComponent.id, typeId)
    );
    if (selectedTypeId === typeId) {
      const remaining = currentTypes.filter((tp) => tp.id !== typeId);
      setSelectedTypeId(remaining[0]?.id || '');
    }
  };

  // Inject live Theme Default Component Types CSS into DOM immediately
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const activeThemeObj = themes.find((th) => th.id === selectedThemeId);
    const liveTypeCss = exportStudioCustomComponentStyles(components, activeThemeObj);
    let styleEl = document.getElementById('atom-studio-live-types') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'atom-studio-live-types';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = liveTypeCss;
  }, [components, selectedThemeId, themes]);

  const handleSetThemeComponentType = useCallback(
    (componentId: string, typeId: string) => {
      setThemes((prev) =>
        prev.map((th) =>
          th.id === selectedThemeId
            ? {
                ...th,
                componentTypes: {
                  ...(th.componentTypes || {}),
                  [componentId]: typeId,
                },
              }
            : th
        )
      );
    },
    [selectedThemeId]
  );

  const handleCreateVariable = (draft: {
    id: string;
    name: string;
    description: string;
  }) => {
    const res = ComponentCatalogService.createVariable(
      components,
      currentComponent.id,
      currentVariable,
      draft
    );
    if (!res) return;
    setComponents(res.components);
    setSelectedVariableId(res.createdVar.id);
    updateUrl('components', currentComponent.id, res.createdVar.id, selectedThemeId);
    setIsAddVariableOpen(false);
  };

  // Every palette mutation funnels through here so token edits share
  // one undo/redo stack. Rapid edits to the same field (typing, color
  // picker drag) coalesce into a single undo step.
  const commitPaletteVariables = useCallback(
    (next: PaletteVariable[], coalesceKey?: string) => {
      const now = Date.now();
      const last = lastPaletteEditRef.current;
      const coalesce =
        coalesceKey !== undefined && last?.key === coalesceKey && now - last.at < 900;
      if (!coalesce) {
        setPaletteHistory((prev) => pushPaletteHistory(prev, paletteVariablesRef.current));
      }
      lastPaletteEditRef.current = coalesceKey ? { key: coalesceKey, at: now } : null;
      setPaletteVariables(next);
    },
    []
  );

  const undoPaletteEdit = useCallback(() => {
    const result = undoPaletteHistory(paletteHistoryRef.current, paletteVariablesRef.current);
    if (!result) return;
    lastPaletteEditRef.current = null;
    setPaletteHistory(result.state);
    setPaletteVariables(result.variables);
  }, []);

  const redoPaletteEdit = useCallback(() => {
    const result = redoPaletteHistory(paletteHistoryRef.current, paletteVariablesRef.current);
    if (!result) return;
    lastPaletteEditRef.current = null;
    setPaletteHistory(result.state);
    setPaletteVariables(result.variables);
  }, []);

  // Ctrl+Z / Ctrl+Shift+Z for token edits, only on the palette tab and
  // only outside text fields (native text undo wins while typing).
  useEffect(() => {
    if (activeTab !== 'palette') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const undo = isUndoShortcut(event);
      const redo = isRedoShortcut(event);
      if (!undo && !redo) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (tag === 'INPUT' && (target as HTMLInputElement).type !== 'color') return;
      event.preventDefault();
      if (undo) undoPaletteEdit();
      else redoPaletteEdit();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, undoPaletteEdit, redoPaletteEdit]);

  const handleCreatePalette = (draft: {
    id: string;
    name: string;
    category: PaletteVariable['category'];
    value: string;
    description: string;
    family: string;
  }) => {
    if (!draft.name.trim() || !draft.id.trim() || !draft.value.trim()) return;
    commitPaletteVariables(PaletteRepository.createToken(paletteVariablesRef.current, draft));
    setIsAddPaletteOpen(false);
  };

  const handleSaveEditPalette = (
    tokenId: string,
    patch: { name: string; value: string; description: string }
  ) => {
    commitPaletteVariables(
      PaletteRepository.updateToken(paletteVariablesRef.current, tokenId, patch)
    );
    setEditingPalette(null);
  };

  const handleInlineUpdatePalette = useCallback(
    (tokenId: string, patch: { name?: string; value?: string; description?: string }) => {
      const field = Object.keys(patch)[0] ?? 'value';
      commitPaletteVariables(
        PaletteRepository.updateToken(paletteVariablesRef.current, tokenId, patch),
        `${tokenId}:${field}`
      );
    },
    [commitPaletteVariables]
  );

  const handleDeletePalette = (palId: string) => {
    commitPaletteVariables(PaletteRepository.deleteToken(paletteVariablesRef.current, palId));
    setSelectedPaletteId((prev) => (prev === palId ? null : prev));
  };

  const handleReplaceAndDeletePalette = (tokenId: string, replacementId: string) => {
    if (!replacementId || replacementId === tokenId) return;
    setComponents((prev) =>
      prev.map((component) => ({
        ...component,
        variables: component.variables.map((variable) => ({
          ...variable,
          tokenBindings: Object.fromEntries(
            Object.entries(variable.tokenBindings ?? {}).map(([key, bound]) => [
              key,
              bound === tokenId ? replacementId : bound,
            ])
          ),
          typeBindings: variable.typeBindings
            ? Object.fromEntries(
                Object.entries(variable.typeBindings).map(([typeId, bindings]) => [
                  typeId,
                  Object.fromEntries(
                    Object.entries(bindings ?? {}).map(([key, bound]) => [
                      key,
                      bound === tokenId ? replacementId : bound,
                    ])
                  ),
                ])
              )
            : variable.typeBindings,
        })),
      }))
    );
    setThemes((prev) =>
      prev.map((theme) =>
        theme.paletteBindings
          ? {
              ...theme,
              paletteBindings: Object.fromEntries(
                Object.entries(theme.paletteBindings).map(([slot, bound]) => [
                  slot,
                  bound === tokenId ? replacementId : bound,
                ])
              ),
            }
          : theme
      )
    );
    setStatusTokens((prev) =>
      prev.map((st) => ({
        ...st,
        paletteId: st.paletteId === tokenId ? replacementId : st.paletteId,
        hoverPaletteId: st.hoverPaletteId === tokenId ? replacementId : st.hoverPaletteId,
        subtlePaletteId: st.subtlePaletteId === tokenId ? replacementId : st.subtlePaletteId,
      }))
    );
    setPaletteVariables((prev) =>
      PaletteRepository.deleteToken(
        prev.map((p) =>
          p.value.trim() === `var(${tokenId})` ? { ...p, value: `var(${replacementId})` } : p
        ),
        tokenId
      )
    );
    // Bindings moved across components/themes/status, so the palette-only
    // undo stack no longer describes a safe restore point.
    setPaletteHistory(emptyPaletteHistory());
    lastPaletteEditRef.current = null;
    setSelectedPaletteId(replacementId);
  };

  const handleApplyPaletteScale = (scaleTokens: PaletteVariable[]) => {
    commitPaletteVariables(PaletteRepository.addScale(paletteVariablesRef.current, scaleTokens));
  };

  const handleAddPaletteScale = (newTokens: PaletteVariable[], family: string) => {
    commitPaletteVariables(PaletteRepository.addScale(paletteVariablesRef.current, newTokens));
    setColorFamilyFilter(family);
    setPaletteCategoryFilter('color');
  };

  const handleUpdateFontToken = (tokenId: string, value: string, cdnUrl?: string) => {
    commitPaletteVariables(
      PaletteRepository.upsertFontToken(paletteVariablesRef.current, tokenId, value, cdnUrl),
      `${tokenId}:value`
    );
  };

  const handleSubmittedComponent = ({
    component,
    registry,
    filesWritten,
    specErrors,
    templateErrors,
  }: {
    component: StudioComponentDefinition;
    registry: StudioRegistry;
    filesWritten: string[];
    specErrors?: Array<{ file: string; errors: string[] }>;
    templateErrors?: string[];
  }) => {
    if (Array.isArray(registry.statusTokens) && registry.statusTokens.length > 0) {
      setStatusTokens(registry.statusTokens);
    }
    if (Array.isArray(registry.paletteVariables) && registry.paletteVariables.length > 0) {
      setPaletteVariables(registry.paletteVariables);
    }
    if (Array.isArray(registry.components) && registry.components.length > 0) {
      setComponents(registry.components);
    }
    const firstTypeId = component.types?.[0]?.id || 'standard';
    const firstVarId = component.variables?.[0]?.id || 'default';
    setSelectedComponentId(component.id);
    setSelectedTypeId(firstTypeId);
    setSelectedVariableId(firstVarId);
    updateUrl('components', component.id, firstVarId, selectedThemeId);
    emitStudioRegistryUpdated(registry);
    setExternalChange(null);
    setCaptureBaseline(true);
    const submitWarnings = [
      ...(specErrors || []).map((e) => `${e.file}: ${e.errors.join('; ')}`),
      ...(templateErrors || []),
    ];
    setStatusMessage(
      submitWarnings.length > 0
        ? locale === 'ko'
          ? `⚠ '${component.id}' 등록 완료 — 무효한 컴포넌트 스펙: ${submitWarnings.join(' / ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요`
          : `⚠ Registered '${component.id}' — invalid component specs: ${submitWarnings.join(' / ')} — the regenerated manifest/AI guides list a component that cannot build as usable`
        : locale === 'ko'
          ? `✅ '${component.id}' 등록 및 프로젝트 반영 완료 (${filesWritten.join(', ')})`
          : `✅ Registered '${component.id}' (${filesWritten.join(', ')})`
    );
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleImportedProject = ({
    registry,
    importedComponents,
    filesWritten,
    specErrors,
    templateErrors,
  }: {
    registry: StudioRegistry;
    importedComponents: string[];
    filesWritten: string[];
    specErrors?: Array<{ file: string; errors: string[] }>;
    templateErrors?: string[];
  }) => {
    if (Array.isArray(registry.statusTokens) && registry.statusTokens.length > 0) {
      setStatusTokens(registry.statusTokens);
    }
    if (Array.isArray(registry.paletteVariables) && registry.paletteVariables.length > 0) {
      setPaletteVariables(registry.paletteVariables);
    }
    if (Array.isArray(registry.components) && registry.components.length > 0) {
      setComponents(registry.components);
    }
    if (Array.isArray(registry.themes) && registry.themes.length > 0) {
      setThemes(mergeWithCuratedThemes(registry.themes));
    }
    if (registry.activeThemeId) {
      setSelectedThemeId(registry.activeThemeId);
      setSavedThemeId(registry.activeThemeId);
      setHasUnsavedThemeEdits(false);
    }
    emitStudioRegistryUpdated(registry);
    setExternalChange(null);
    setCaptureBaseline(true);
    const importWarnings = [
      ...(specErrors || []).map((e) => `${e.file}: ${e.errors.join('; ')}`),
      ...(templateErrors || []),
    ];
    setStatusMessage(
      importWarnings.length > 0
        ? locale === 'ko'
          ? `⚠ 프로젝트 분석 반영 완료 — 무효한 컴포넌트 스펙: ${importWarnings.join(' / ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요`
          : `⚠ Imported — invalid component specs: ${importWarnings.join(' / ')} — the regenerated manifest/AI guides list a component that cannot build as usable`
        : locale === 'ko'
          ? `✅ 프로젝트 분석 반영 완료: ${importedComponents.length}개 컴포넌트 (${filesWritten.length}개 파일 갱신)`
          : `✅ Imported ${importedComponents.length} components (${filesWritten.length} files updated)`
    );
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleCopyCode = (code: string, varId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedVarCode(varId);
    setTimeout(() => setCopiedVarCode(null), 2000);
  };

  const handleCopyPalette = (id: string) => {
    navigator.clipboard.writeText(`var(${id})`);
    setCopiedPaletteId(id);
    setTimeout(() => setCopiedPaletteId(null), 1800);
  };

  const copyStudioCommand = () => {
    navigator.clipboard.writeText('npx atomsystem studio');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const handleSaveToProject = async (brandOverride?: { name: string; slogan?: string; logoUrl?: string | null; logoHeight?: number }) => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const tokensJson = exportStudioToTokensJson(paletteVariables, components, statusTokens, {
        activeThemeId: selectedThemeId,
        themes,
        ...(brandOverride ? { brand: brandOverride } : {}),
      });
      const activeThemeObj = themes.find((th) => th.id === selectedThemeId);
      const cssString = exportStudioToCSS(
        paletteVariables,
        components,
        statusTokens,
        undefined,
        activeThemeObj
      );
      const registryPayload: StudioRegistry = {
        version: ATOM_VERSION,
        updatedAt: new Date().toISOString(),
        activeThemeId: selectedThemeId,
        ...(brandOverride ? { brand: brandOverride } : {}),
        statusTokens,
        paletteVariables,
        components,
        themes,
      };
      const data = await StudioPersistenceClient.saveProject({
        registry: registryPayload,
        tokensJson,
        cssString,
      });
      emitStudioRegistryUpdated(data?.registry || registryPayload);
      setSavedThemeId(selectedThemeId);
      setHasUnsavedThemeEdits(false);
      setExternalChange(null);
      setCaptureBaseline(true);
      setSaveSuccess(true);
      // The save regenerated manifest/AI guides; a component file that
      // cannot build must not hide behind the plain success message.
      const saveWarnings: string[] = [];
      if (data?.specErrors?.length) {
        saveWarnings.push(locale === 'ko'
          ? `무효한 컴포넌트 스펙: ${data.specErrors.map((e) => `${e.file}: ${e.errors.join('; ')}`).join(' / ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요`
          : `Invalid component specs: ${data.specErrors.map((e) => `${e.file}: ${e.errors.join('; ')}`).join(' / ')} — the regenerated manifest/AI guides list a component that cannot build as usable`);
      }
      if (data?.templateErrors?.length) {
        saveWarnings.push(locale === 'ko'
          ? `템플릿 오류: ${data.templateErrors.join(' / ')}`
          : `Template errors: ${data.templateErrors.join(' / ')}`);
      }
      setStatusMessage(saveWarnings.length ? `⚠ ${saveWarnings.join(' / ')}` : t('saveSuccessMsg'));
      setTimeout(() => {
        setSaveSuccess(false);
        setStatusMessage(null);
      }, 3500);
      return true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setStatusMessage(`${t('saveFailMsg')}${message}`);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetAll = () => {
    setPaletteHistory(emptyPaletteHistory());
    setSelectedPaletteId(null);
    setPaletteVariables(INITIAL_PALETTE_VARIABLES);
    setComponents(INITIAL_STUDIO_COMPONENTS);
    handleSelectTheme('ocean-blue');
    resetTheme();
  };

  // External SSOT changes (CLI/MCP/Figma) arrive over SSE. They are
  // never applied automatically: the banner lets the designer reload
  // the latest files or keep the edits on screen.
  useEffect(() => {
    if (!studioApiAvailable || typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/studio/events');
    const onChanged = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as StudioExternalChange;
        if (Array.isArray(data.files) && data.files.length > 0) {
          setExternalChange({ files: data.files, at: data.at || new Date().toISOString() });
        }
      } catch {
        // Ignore malformed events; the next change re-notifies.
      }
    };
    source.addEventListener('ssot-changed', onChanged);
    return () => {
      source.removeEventListener('ssot-changed', onChanged);
      source.close();
    };
  }, [studioApiAvailable]);

  // Token usage from the local studio API (manifest bindings + SSOT
  // used flags), merged into the palette audit. Web preview has no
  // local API, so it falls back to locally computed bindings only.
  useEffect(() => {
    if (!studioApiAvailable || activeTab !== 'palette') return;
    let cancelled = false;
    (async () => {
      try {
        const [componentRes, tokenRes] = await Promise.all([
          fetch('/api/studio/component-tokens'),
          fetch('/api/studio/tokens?tier=palette&limit=500'),
        ]);
        if (!componentRes.ok || !tokenRes.ok) return;
        const componentData = (await componentRes.json()) as {
          components?: Array<{
            id: string;
            name: string;
            tokens?: Array<{
              token: string;
              usages?: Array<{ variant: string; property: string }>;
            }>;
          }>;
        };
        const tokenData = (await tokenRes.json()) as {
          tokens?: Array<{ id: string | null; used?: boolean }>;
        };
        if (cancelled) return;
        const sites = new Map<string, ComponentBindingSite[]>();
        for (const component of componentData.components ?? []) {
          for (const entry of component.tokens ?? []) {
            const list = sites.get(entry.token) ?? [];
            for (const usage of entry.usages ?? []) {
              list.push({
                componentId: component.id,
                componentName: component.name,
                variableId: usage.variant,
                propertyKey: usage.property,
              });
            }
            sites.set(entry.token, list);
          }
        }
        const usedIds = new Set<string>();
        for (const entry of tokenData.tokens ?? []) {
          if (entry.id && entry.used) usedIds.add(entry.id);
        }
        setRemoteTokenUsage({ sites, usedIds });
      } catch {
        // Keep the local audit; the API merge is an enhancement.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [studioApiAvailable, activeTab]);

  const reloadExternalChanges = useCallback(async () => {
    const data = await StudioPersistenceClient.loadRegistry();
    const reg = data?.registry;
    if (!reg) return;
    if (Array.isArray(reg.themes) && reg.themes.length > 0) {
      setThemes(mergeWithCuratedThemes(reg.themes));
    }
    if (reg.activeThemeId) {
      setSavedThemeId(reg.activeThemeId);
      setSelectedThemeId(reg.activeThemeId);
      const active = (reg.themes || []).find((th) => th.id === reg.activeThemeId);
      if (active) {
        const cfg = studioThemeToThemeConfig(
          active,
          Array.isArray(reg.paletteVariables) && reg.paletteVariables.length > 0
            ? reg.paletteVariables
            : paletteVariables
        );
        applyThemeToDOM(cfg);
        applyFullTheme(cfg);
      }
    }
    if (Array.isArray(reg.statusTokens) && reg.statusTokens.length > 0) {
      setStatusTokens(reg.statusTokens);
    }
    if (Array.isArray(reg.paletteVariables) && reg.paletteVariables.length > 0) {
      setPaletteVariables(reg.paletteVariables);
    }
    if (Array.isArray(reg.components) && reg.components.length > 0) {
      setComponents(reg.components);
    }
    setHasUnsavedThemeEdits(false);
    setPaletteHistory(emptyPaletteHistory());
    setExternalChange(null);
    setCaptureBaseline(true);
  }, [applyFullTheme, paletteVariables]);

  const dismissExternalChange = useCallback(() => setExternalChange(null), []);

  const saveRef = useRef(handleSaveToProject);
  saveRef.current = handleSaveToProject;
  const isSavingRef = useRef(isSaving);
  isSavingRef.current = isSaving;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSaveShortcut(event)) return;
      event.preventDefault();
      if (!isSavingRef.current) void saveRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const completeOnboarding = async (brandOverride?: { name: string }) => {
    // Stay in onboarding when the save was rejected; exiting would
    // present the setup as applied while nothing was written. The
    // failure reason is already in the status message.
    if (await handleSaveToProject(brandOverride)) {
      exitOnboarding();
    }
  };

  const filteredComponents = useMemo(
    () =>
      ComponentCatalogService.filterComponents(components, {
        category: categoryFilter,
        query: searchQuery,
      }),
    [categoryFilter, components, searchQuery]
  );

  const displayedPalettes = useMemo(
    () =>
      PaletteRepository.filterTokens(paletteVariables, {
        category: paletteCategoryFilter,
        family: colorFamilyFilter,
        query: paletteSearchQuery,
      }),
    [colorFamilyFilter, paletteCategoryFilter, paletteSearchQuery, paletteVariables]
  );

  const colorFamilies = useMemo(
    () => PaletteRepository.extractColorFamilies(paletteVariables, locale),
    [locale, paletteVariables]
  );

  const dynamicFamilyKeys = useMemo(
    () => colorFamilies.filter((f) => f.id !== 'all').map((f) => f.id),
    [colorFamilies]
  );

  const paletteAudits = useMemo(() => {
    const activeTheme = themes.find((th) => th.id === selectedThemeId);
    return auditPaletteTokens({
      palettes: paletteVariables,
      components,
      themes,
      statusTokens,
      contrastReferences: {
        // atom-ignore-start: contrast reference fallbacks when the theme value is not a hex
        bgPrimary: normalizeHex(activeTheme?.colors.bgPrimary) ?? '#ffffff',
        textPrimary: normalizeHex(activeTheme?.colors.textPrimary) ?? '#0f172a',
        // atom-ignore-end
      },
      remoteSites: remoteTokenUsage?.sites,
      remoteUsedIds: remoteTokenUsage?.usedIds,
    });
  }, [paletteVariables, components, themes, statusTokens, selectedThemeId, remoteTokenUsage]);

  const paletteAuditCounts = useMemo(() => {
    let used = 0;
    let contrast = 0;
    for (const audit of paletteAudits.values()) {
      if (audit.used) used += 1;
      if (audit.contrastWarning) contrast += 1;
    }
    return {
      all: paletteAudits.size,
      used,
      unused: paletteAudits.size - used,
      contrast,
    };
  }, [paletteAudits]);

  const value: StudioContextValue = {
    locale,
    t,
    activeTab,
    handleSelectTab,
    isLocalHost,
    setIsLocalHost,
    hostname,
    copiedCli,
    copyStudioCommand,
    isSaving,
    saveSuccess,
    statusMessage,
    setStatusMessage,
    handleSaveToProject,
    handleResetAll,
    isDirty,
    externalChange,
    reloadExternalChanges,
    dismissExternalChange,
    themes,
    selectedThemeId,
    savedThemeId,
    hasUnsavedThemeEdits,
    handleSelectTheme,
    handleCreateTheme,
    handleUpdateTheme,
    handleDeleteTheme,
    handleToggleThemeMode,
    statusTokens,
    paletteVariables,
    components,
    filteredComponents,
    localComponents,
    handleToggleLocalComponent,
    projectInfo,
    migrationFixes,
    handleFixLegacy,
    currentComponent,
    currentVariable,
    currentTypes,
    currentType,
    currentStatusProps,
    selectedComponentId,
    selectedVariableId,
    selectedTypeId,
    setSelectedTypeId,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    handleSelectComponent,
    handleSelectVariable,
    handleJumpToComponent,
    stageStatuses,
    setStageStatuses,
    stageVariables,
    setStageVariables,
    stageSizes,
    setStageSizes,
    stageIconSlots,
    setStageIconSlots,
    inspectorStatusTab,
    handleSelectInspectorStatus,
    codeSnippetLang,
    setCodeSnippetLang,
    copiedVarCode,
    handleCopyCode,
    getPaletteValue,
    handleUpdateBinding,
    handleApplyVariableBindings,
    handleCreateType,
    handleDeleteType,
    handleSetThemeComponentType,
    handleCreateVariable,
    handleCreatePalette,
    handleSaveEditPalette,
    handleInlineUpdatePalette,
    handleDeletePalette,
    handleReplaceAndDeletePalette,
    handleApplyPaletteScale,
    canUndoPalette: paletteHistory.past.length > 0,
    canRedoPalette: paletteHistory.future.length > 0,
    undoPaletteEdit,
    redoPaletteEdit,
    handleAddPaletteScale,
    handleUpdateFontToken,
    handleSubmittedComponent,
    handleImportedProject,
    paletteCategoryFilter,
    setPaletteCategoryFilter,
    colorFamilyFilter,
    setColorFamilyFilter,
    paletteSearchQuery,
    setPaletteSearchQuery,
    displayedPalettes,
    dynamicFamilyKeys,
    colorFamilies,
    copiedPaletteId,
    handleCopyPalette,
    selectedPaletteId,
    setSelectedPaletteId,
    paletteUsageFilter,
    setPaletteUsageFilter,
    paletteAudits,
    paletteAuditCounts,
    tokenUsageSource: remoteTokenUsage ? 'api' : 'local',
    isAddTypeOpen,
    setIsAddTypeOpen,
    isAddVariableOpen,
    setIsAddVariableOpen,
    isAddPaletteOpen,
    setIsAddPaletteOpen,
    isPaletteGeneratorOpen,
    setIsPaletteGeneratorOpen,
    isSubmitComponentOpen,
    setIsSubmitComponentOpen,
    isImportProjectOpen,
    setIsImportProjectOpen,
    isTokenEditorOpen,
    setIsTokenEditorOpen,
    editingPalette,
    setEditingPalette,
    isOnboarding,
    onboardingStep,
    setOnboardingStep,
    onboardingMode,
    setOnboardingMode,
    startOnboarding,
    completeOnboarding,
    exitOnboarding,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside <StudioProvider>');
  }
  return ctx;
}
