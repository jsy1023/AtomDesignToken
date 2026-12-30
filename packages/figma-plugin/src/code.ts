// Figma Plugin Canvas Sandbox Code
// AtomSystem Studio for Figma:
// 1. 2-Tier Figma Variables + Multi-Theme Modes
// 2. Direct Layer Token Applier (Tokens Studio style click-to-apply)
// 3. Exact DOM-to-Figma Scene Graph Renderer (Zero guessing, 100% faithful to Local Studio DOM)

import {
  PLUGIN_DATA_KEYS,
  canonicalStringify,
  decodeVariantNamesStamp,
  encodeVariantNamesStamp,
  pascalCaseId,
  planCompositeSync,
  planManifestSync,
  planSlotHostFrames,
  planRemovedVariables,
  sha256Hex,
  validateAtomManifest,
  variantNameMatches,
  type AtomManifestLike,
  type CompositeSyncMode,
  type ExistingFigmaComponent,
  type ManifestSyncPlanEntry,
} from './manifestSync';
import { formatBatchProgressLine, planBatchSync, runBatchSync, type BatchItemStatus } from './batchSync';
import {
  compositionCanAssemble,
  figmaAutoLayoutAlignment,
  figmaLayoutTokenBindings,
  planFigmaTextWrites,
  figmaStructuredTextSequences,
  matchFigmaTextSequence,
  attemptedFigmaContentProps,
  figmaStateVariantGroups,
  figmaStateVariantProps,
  unappliedFigmaContentProps,
  figmaSlotFrameNames,
  formatCompositionReportLines,
  parseCompositionPlanJson,
  pickFigmaVariant,
  planCompositionAssembly,
  validateCompositionRequest,
  type AssemblyStep,
  type CompositionNode,
  type CompositionPlan,
  type CompositionReport,
} from './compositionPlan';
import {
  buildDriftReport,
  formatDriftReportLines,
  type FigmaDriftSnapshot,
} from './driftReport';

figma.showUI(__html__, { width: 500, height: 740, themeColors: true });

function parseCssColor(colorStr: string): { r: number; g: number; b: number; a: number } | null {
  if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return null;
  const s = colorStr.trim();

  if (s.startsWith('#')) {
    let c = s.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    if (isNaN(num)) return null;
    if (c.length === 8) {
      return {
        r: ((num >> 24) & 255) / 255,
        g: ((num >> 16) & 255) / 255,
        b: ((num >> 8) & 255) / 255,
        a: (num & 255) / 255,
      };
    }
    return {
      r: ((num >> 16) & 255) / 255,
      g: ((num >> 8) & 255) / 255,
      b: (num & 255) / 255,
      a: 1,
    };
  }

  const rgbMatch = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  if (rgbMatch) {
    return {
      r: Math.min(255, parseFloat(rgbMatch[1])) / 255,
      g: Math.min(255, parseFloat(rgbMatch[2])) / 255,
      b: Math.min(255, parseFloat(rgbMatch[3])) / 255,
      a: rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1,
    };
  }
  return null;
}

function getTokenValue(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  for (const k of Object.keys(obj)) {
    if (k.charCodeAt(0) === 36 && k.slice(1) === 'value') return obj[k];
    if (k === 'value') return obj[k];
  }
  return undefined;
}

function getTokenDesc(obj: any): string {
  if (!obj || typeof obj !== 'object') return '';
  for (const k of Object.keys(obj)) {
    if (k.charCodeAt(0) === 36 && k.slice(1) === 'description') return obj[k];
    if (k === 'description') return obj[k];
  }
  return '';
}

function parsePixel(val: any): number | null {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const matched = val.match(/^([\d.]+)px$/);
    if (matched) return parseFloat(matched[1]);
    const num = parseFloat(val);
    if (!isNaN(num)) return num;
  }
  return null;
}

// 전역 Figma Variable 캐시
const variablesMap: Record<string, Variable> = {};
const resolvedValuesMap: Record<string, any> = {};

function registerVarAlias(keys: (string | undefined)[], variable: Variable, rawVal?: any) {
  for (const k of keys) {
    if (!k) continue;
    variablesMap[k] = variable;
    if (rawVal !== undefined) resolvedValuesMap[k] = rawVal;
  }
  variablesMap[variable.name] = variable;
  if (rawVal !== undefined) resolvedValuesMap[variable.name] = rawVal;
}

function tokenIdToFigmaVarName(tokenId: string, category?: string): string {
  if (tokenId === '--atom-palette-white') return 'color/neutral/white';
  if (tokenId.startsWith('--atom-palette-')) {
    return `color/${tokenId.replace(/^--atom-palette-/, '').replace(/-/g, '/')}`;
  }
  if (tokenId.startsWith('--atom-space-') || category === 'spacing' || category === 'size') {
    return `spacing/${tokenId.replace(/^--atom-space-/, '').replace(/^--atom-/, '')}`;
  }
  if (tokenId.startsWith('--atom-radius-') || category === 'radius') {
    return `radius/${tokenId.replace(/^--atom-radius-/, '')}`;
  }
  if (tokenId.startsWith('--atom-typography-') || tokenId.startsWith('--atom-font-weight-') || category === 'typography') {
    const key = tokenId.replace(/^--atom-typography-/, '').replace(/^--atom-font-weight-/, '');
    return tokenId.includes('weight') ? `typography/weight/${key}` : `typography/size/${key}`;
  }
  if (tokenId.startsWith('--atom-color-')) {
    const raw = tokenId.replace(/^--atom-color-/, '');
    let state = 'default';
    let key = raw;
    if (raw.endsWith('-hover')) {
      state = 'hover';
      key = raw.slice(0, -6);
    } else if (raw.endsWith('-subtle')) {
      state = 'subtle';
      key = raw.slice(0, -7);
    }
    if (key === 'destructive') key = 'danger';
    return `color/${key}/${state}`;
  }
  return tokenId.replace(/^--atom-/, '').replace(/-/g, '/');
}

function findVariableByTokenId(tokenId?: string, category?: string): Variable | null {
  if (!tokenId) return null;
  if (variablesMap[tokenId]) return variablesMap[tokenId];

  const expectedName = tokenIdToFigmaVarName(tokenId, category);
  const localVars = figma.variables.getLocalVariables();
  const found = localVars.find((v: any) => v.name === expectedName || v.name === tokenId);
  if (found) {
    variablesMap[tokenId] = found;
    variablesMap[found.name] = found;
    return found;
  }
  return null;
}


// ============================================================================
// 0. MANIFEST CONTRACT (atom.manifest.json) — idempotent sync identity
// ============================================================================
// The studio UI sends the generated atom.manifest.json with sync payloads.
// It is validated (schemaVersion + recomputed contentHash) before anything
// in the file is touched, and its component ids are stamped into pluginData
// so re-imports update the same Figma nodes instead of duplicating them.
function requireValidManifest(payload: any): AtomManifestLike | null {
  if (!payload?.manifest) return null;
  const result = validateAtomManifest(payload.manifest);
  if (!result.ok || !result.manifest) {
    throw new Error(`atom.manifest.json 검증 실패: ${result.errors.join('; ')}`);
  }
  return result.manifest;
}

function getPluginDataSafe(node: any, key: string): string {
  try {
    return node?.getPluginData?.(key) || '';
  } catch (e) {
    return '';
  }
}

function setPluginDataSafe(node: any, key: string, value: string) {
  try {
    node?.setPluginData?.(key, value);
  } catch (e) {}
}

/**
 * Variant names as they stand right after a sync: the set's actual child
 * names (Figma may have normalized them in combineAsVariants, and retained
 * legacy variants are part of the baseline), or the synced scene names for
 * a single component. Stamped so drift can compare variant names exactly.
 */
function variantNamesAfterSync(node: any, variantScenes: any[]): string[] {
  if (node?.type === 'COMPONENT_SET' && Array.isArray(node.children)) {
    return node.children
      .filter((child: any) => child.type === 'COMPONENT')
      .map((child: any) => child.name);
  }
  return variantScenes
    .map((scene: any) => scene?.name)
    .filter((name: any) => typeof name === 'string' && name.trim().length > 0);
}

function stampManifestData(
  node: any,
  componentId: string,
  fingerprint: string,
  manifest: AtomManifestLike | null,
  sceneHash?: string,
  variantNames?: string[],
  syncMode?: CompositeSyncMode
) {
  setPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId, componentId);
  setPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint, fingerprint);
  if (manifest) {
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.contentHash, manifest.contentHash);
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.schemaVersion, String(manifest.schemaVersion));
  }
  if (sceneHash) setPluginDataSafe(node, PLUGIN_DATA_KEYS.sceneHash, sceneHash);
  if (syncMode) setPluginDataSafe(node, PLUGIN_DATA_KEYS.syncMode, syncMode);
  if (variantNames) {
    // Oversized sets encode to null: clear any stale stamp so drift falls
    // back to legacy behavior instead of comparing against a partial set.
    setPluginDataSafe(
      node,
      PLUGIN_DATA_KEYS.variantNames,
      encodeVariantNamesStamp(variantNames) ?? ''
    );
  }
}

// ============================================================================
// 1. 2-TIER VARIABLES & MULTI-THEME MODES SYNC
// ============================================================================
async function syncAllTokens(payload: any) {
  const manifest = requireValidManifest(payload);
  const tokensData = payload?.tokens || payload;
  const studioRegistry = payload?.registry;

  const collections = figma.variables.getLocalVariableCollections();
  let primCollection = collections.find((c: any) => c.name === "1. AtomSystem Primitives");
  if (!primCollection) {
    primCollection = figma.variables.createVariableCollection("1. AtomSystem Primitives");
    primCollection.renameMode(primCollection.modes[0].modeId, "Value");
  }
  const primModeId = primCollection.modes[0].modeId;

  let semCollection = collections.find((c: any) => c.name === "2. AtomSystem Semantic");
  if (!semCollection) {
    semCollection = figma.variables.createVariableCollection("2. AtomSystem Semantic");
  }

  // 테마 Modes 등록 (Figma 플랜이 허용하는 한도까지 테마 모드 추가)
  const themes: any[] = Array.isArray(studioRegistry?.themes) && studioRegistry.themes.length > 0
    ? studioRegistry.themes
    : [{ id: 'ocean-blue', name: 'Ocean Blue (Light)', mode: 'light' }];

  const themeModeIds: Record<string, string> = {};
  semCollection.renameMode(semCollection.modes[0].modeId, themes[0].name || 'Default');
  themeModeIds[themes[0].id] = semCollection.modes[0].modeId;

  for (let i = 1; i < Math.min(themes.length, 4); i++) {
    const th = themes[i];
    const existingMode = semCollection.modes.find((m: any) => m.name === th.name);
    if (existingMode) {
      themeModeIds[th.id] = existingMode.modeId;
    } else {
      try {
        const newModeId = semCollection.addMode(th.name);
        themeModeIds[th.id] = newModeId;
      } catch (e) {
        // Free plan mode limit fallback
        break;
      }
    }
  }

  const localVars = figma.variables.getLocalVariables();
  let createdCount = 0;

  const upsertVar = (
    col: VariableCollection,
    name: string,
    type: VariableResolvedDataType,
    scopes: VariableScope[],
    desc?: string
  ): Variable => {
    let v = localVars.find((item: any) => item.name === name && item.variableCollectionId === col.id);
    if (!v) {
      v = figma.variables.createVariable(name, col, type);
      localVars.push(v);
    }
    if (desc) v.description = desc;
    try { v.scopes = scopes; } catch (e) {}
    createdCount++;
    return v;
  };

  // A. Primitives (Studio Registry paletteVariables)
  if (Array.isArray(studioRegistry?.paletteVariables)) {
    for (const pv of studioRegistry.paletteVariables) {
      if (pv.category === 'color' && typeof pv.value === 'string' && pv.value.startsWith('#')) {
        const cleanName = pv.id.replace(/^--atom-palette-/, '').replace(/-/g, '/');
        const varName = `color/${cleanName}`;
        const v = upsertVar(primCollection, varName, "COLOR", ['ALL_FILLS', 'STROKE_COLOR'], pv.description || pv.name);
        const rgba = parseCssColor(pv.value) || { r: 0.19, g: 0.51, b: 0.96, a: 1 };
        v.setValueForMode(primModeId, { r: rgba.r, g: rgba.g, b: rgba.b });
        registerVarAlias([pv.id, varName], v, pv.value);
      } else if (pv.category === 'spacing' || pv.category === 'size') {
        const px = parsePixel(pv.value);
        if (px !== null) {
          const key = pv.id.replace(/^--atom-space-/, '').replace(/^--atom-/, '');
          const varName = `spacing/${key}`;
          const v = upsertVar(primCollection, varName, "FLOAT", ['GAP', 'WIDTH_HEIGHT'], pv.description || pv.name);
          v.setValueForMode(primModeId, px);
          registerVarAlias([pv.id, varName], v, px);
        }
      } else if (pv.category === 'radius') {
        const px = parsePixel(pv.value);
        if (px !== null) {
          const key = pv.id.replace(/^--atom-radius-/, '');
          const varName = `radius/${key}`;
          const v = upsertVar(primCollection, varName, "FLOAT", ['CORNER_RADIUS'], pv.description || pv.name);
          v.setValueForMode(primModeId, px);
          registerVarAlias([pv.id, varName], v, px);
        }
      } else if (pv.category === 'typography') {
        const px = parsePixel(pv.value);
        if (px !== null) {
          const key = pv.id.replace(/^--atom-typography-/, '').replace(/^--atom-font-weight-/, '');
          const varName = pv.id.includes('weight') ? `typography/weight/${key}` : `typography/size/${key}`;
          const v = upsertVar(primCollection, varName, "FLOAT", ['FONT_SIZE', 'FONT_WEIGHT'], pv.description || pv.name);
          v.setValueForMode(primModeId, px);
          registerVarAlias([pv.id, varName], v, px);
        }
      }
    }
  }

  // White & Black Primitives 보장
  if (!variablesMap['--atom-palette-white']) {
    const wv = upsertVar(primCollection, 'color/neutral/white', 'COLOR', ['ALL_FILLS', 'STROKE_COLOR'], 'Pure White');
    wv.setValueForMode(primModeId, { r: 1, g: 1, b: 1 });
    registerVarAlias(['--atom-palette-white', 'color/neutral/white'], wv, '#ffffff');
  }

  // B. Semantic Collection (Variable Alias + Theme Modes)
  if (Array.isArray(studioRegistry?.statusTokens)) {
    for (const st of studioRegistry.statusTokens) {
      const bindSemanticState = (suffix: string, varId: string, defaultPalId: string, desc: string) => {
        const semName = `color/${st.key}/${suffix}`;
        const semVar = upsertVar(semCollection!, semName, "COLOR", ['ALL_FILLS', 'STROKE_COLOR'], desc);

        for (const th of themes) {
          const modeId = themeModeIds[th.id];
          if (!modeId) continue;
          let palIdForTheme = defaultPalId;
          if (suffix === 'default' && th.semanticOverrides?.[st.key]) {
            palIdForTheme = th.semanticOverrides[st.key];
          }
          const targetPrim = variablesMap[palIdForTheme];
          if (targetPrim) {
            semVar.setValueForMode(modeId, figma.variables.createVariableAlias(targetPrim));
          } else {
            const hex = resolvedValuesMap[palIdForTheme] || '#3182f6';
            const rgba = parseCssColor(hex) || { r: 0.19, g: 0.51, b: 0.96, a: 1 };
            semVar.setValueForMode(modeId, { r: rgba.r, g: rgba.g, b: rgba.b });
          }
        }
        registerVarAlias([varId, semName], semVar, resolvedValuesMap[defaultPalId] || '#3182f6');
      };

      bindSemanticState('default', st.id, st.paletteId, st.description);
      bindSemanticState('hover', `${st.id}-hover`, st.hoverPaletteId, `${st.name} Hover`);
      bindSemanticState('subtle', `${st.id}-subtle`, st.subtlePaletteId, `${st.name} Subtle`);
      if (st.key === 'danger') {
        bindSemanticState('default', '--atom-color-destructive', st.paletteId, st.description);
        bindSemanticState('hover', '--atom-color-destructive-hover', st.hoverPaletteId, `${st.name} Hover`);
        bindSemanticState('subtle', '--atom-color-destructive-subtle', st.subtlePaletteId, `${st.name} Subtle`);
      }
    }
  }

  // Stamp manifest identity on synced variables so a later sync can tell
  // which token each variable belongs to, and report (never delete)
  // variables whose token left the manifest.
  let removedVariables: string[] = [];
  if (manifest) {
    const stampedBefore = figma.variables
      .getLocalVariables()
      .map((v: any) => getPluginDataSafe(v, PLUGIN_DATA_KEYS.tokenId))
      .filter(Boolean);
    removedVariables = planRemovedVariables(manifest, stampedBefore);
    for (const [tokenId, variable] of Object.entries(variablesMap)) {
      if (!tokenId.startsWith('--')) continue;
      setPluginDataSafe(variable, PLUGIN_DATA_KEYS.tokenId, tokenId);
      setPluginDataSafe(variable, PLUGIN_DATA_KEYS.contentHash, manifest.contentHash);
      setPluginDataSafe(variable, PLUGIN_DATA_KEYS.schemaVersion, String(manifest.schemaVersion));
    }
  }

  return {
    count: createdCount,
    modesCount: Object.keys(themeModeIds).length,
    manifestContentHash: manifest?.contentHash ?? null,
    removedVariables,
  };
}

// ============================================================================
// 2. TOKENS STUDIO STYLE: DIRECT LAYER TOKEN APPLIER
// ============================================================================
function makeBoundPaintFromCss(cssColorStr: string, tokenId?: string): SolidPaint | null {
  const rgba = parseCssColor(cssColorStr);
  if (!rgba) return null;
  let paint: SolidPaint = {
    type: 'SOLID',
    color: { r: rgba.r, g: rgba.g, b: rgba.b },
    opacity: rgba.a,
  };
  const v = findVariableByTokenId(tokenId, 'color');
  if (v && v.resolvedType === 'COLOR') {
    try {
      paint = figma.variables.setBoundVariableForPaint(paint, 'color', v);
    } catch (e) {}
  }
  return paint;
}

function bindFloatProp(node: any, field: VariableBindableNodeField, numVal: number, tokenId?: string) {
  node[field] = numVal;
  const v = findVariableByTokenId(tokenId);
  if (v && v.resolvedType === 'FLOAT') {
    try {
      node.setBoundVariable(field, v);
    } catch (e) {}
  }
}

async function applyTokenToSelection(payload: {
  tokenId: string;
  value: string;
  category: string;
  targetProp: 'fill' | 'stroke' | 'radius' | 'padding' | 'gap';
}) {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    throw new Error('먼저 피그마 캔버스에서 적용할 프레임이나 도형을 선택해주세요.');
  }

  const { tokenId, value, targetProp } = payload;
  let appliedCount = 0;

  for (const node of selection) {
    if (targetProp === 'fill' && 'fills' in node) {
      const paint = makeBoundPaintFromCss(value, tokenId);
      if (paint) {
        (node as any).fills = [paint];
        appliedCount++;
      }
    } else if (targetProp === 'stroke' && 'strokes' in node) {
      const paint = makeBoundPaintFromCss(value, tokenId);
      if (paint) {
        (node as any).strokes = [paint];
        if (!(node as any).strokeWeight) (node as any).strokeWeight = 1;
        appliedCount++;
      }
    } else if (targetProp === 'radius' && 'cornerRadius' in node) {
      const px = parsePixel(value) ?? 8;
      bindFloatProp(node, 'cornerRadius', px, tokenId);
      bindFloatProp(node, 'topLeftRadius', px, tokenId);
      bindFloatProp(node, 'topRightRadius', px, tokenId);
      bindFloatProp(node, 'bottomLeftRadius', px, tokenId);
      bindFloatProp(node, 'bottomRightRadius', px, tokenId);
      appliedCount++;
    } else if (targetProp === 'padding' && 'paddingLeft' in node) {
      const px = parsePixel(value) ?? 12;
      bindFloatProp(node, 'paddingLeft', px, tokenId);
      bindFloatProp(node, 'paddingRight', px, tokenId);
      bindFloatProp(node, 'paddingTop', px, tokenId);
      bindFloatProp(node, 'paddingBottom', px, tokenId);
      appliedCount++;
    } else if (targetProp === 'gap' && 'itemSpacing' in node) {
      const px = parsePixel(value) ?? 8;
      bindFloatProp(node, 'itemSpacing', px, tokenId);
      appliedCount++;
    }
  }

  return { appliedCount, tokenId };
}

// ============================================================================
// 3. EXACT DOM-TO-FIGMA SCENE GRAPH RENDERER (100% Identical to Studio DOM)
// ============================================================================
function buildFigmaNodeFromDomScene(scene: any, isRootComponent: boolean): SceneNode {
  // 1) SVG Vector Node
  if (scene.kind === 'SVG' && scene.svgMarkup) {
    try {
      const svgFrame = figma.createNodeFromSvg(scene.svgMarkup);
      svgFrame.name = scene.name || 'Icon';
      if (scene.width && scene.height) {
        svgFrame.resize(scene.width, scene.height);
      }
      return svgFrame;
    } catch (e) {
      const fallback = figma.createEllipse();
      fallback.resize(14, 14);
      return fallback;
    }
  }

  // 2) Text Leaf Node
  if (scene.kind === 'TEXT') {
    const textNode = figma.createText();
    textNode.name = scene.name || 'Text';
    const fontStyle = (scene.fontWeight && scene.fontWeight >= 600) ? 'Medium' : 'Regular';
    textNode.fontName = { family: 'Inter', style: fontStyle };
    textNode.fontSize = Math.max(9, Math.round(scene.fontSize || 13));
    textNode.characters = scene.characters || '';
    const paint = makeBoundPaintFromCss(scene.color || '#0f172a', scene.tokenText);
    if (paint) textNode.fills = [paint];
    return textNode;
  }

  // 3) Frame / Component Node (AutoLayout Container)
  const frame: FrameNode | ComponentNode = isRootComponent ? figma.createComponent() : figma.createFrame();
  frame.name = scene.name || 'Frame';
  frame.layoutMode = scene.layoutMode === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL';
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';

  // Alignment mapping from Computed CSS
  if (scene.justifyContent === 'space-between') {
    frame.primaryAxisAlignItems = 'SPACE_BETWEEN';
  } else if (scene.justifyContent === 'flex-end') {
    frame.primaryAxisAlignItems = 'MAX';
  } else if (scene.justifyContent === 'center') {
    frame.primaryAxisAlignItems = 'CENTER';
  } else {
    frame.primaryAxisAlignItems = 'MIN';
  }

  if (scene.alignItems === 'center') {
    frame.counterAxisAlignItems = 'CENTER';
  } else if (scene.alignItems === 'flex-end') {
    frame.counterAxisAlignItems = 'MAX';
  } else {
    frame.counterAxisAlignItems = 'MIN';
  }

  const tok = scene.tokens || {};

  // Gap & Padding + Figma Variable Bindings
  bindFloatProp(frame, 'itemSpacing', Math.round(scene.gap || 0), tok.gap);
  bindFloatProp(frame, 'paddingLeft', Math.round(scene.paddingLeft || 0), tok.px);
  bindFloatProp(frame, 'paddingRight', Math.round(scene.paddingRight || 0), tok.px);
  bindFloatProp(frame, 'paddingTop', Math.round(scene.paddingTop || 0), tok.py);
  bindFloatProp(frame, 'paddingBottom', Math.round(scene.paddingBottom || 0), tok.py);

  // Corner Radius + Figma Variable Binding
  const radPx = Math.round(scene.borderRadius || 0);
  bindFloatProp(frame, 'cornerRadius', radPx, tok.radius);
  bindFloatProp(frame, 'topLeftRadius', radPx, tok.radius);
  bindFloatProp(frame, 'topRightRadius', radPx, tok.radius);
  bindFloatProp(frame, 'bottomLeftRadius', radPx, tok.radius);
  bindFloatProp(frame, 'bottomRightRadius', radPx, tok.radius);

  // Background Fill + Figma Variable Binding
  const bgPaint = makeBoundPaintFromCss(scene.backgroundColor, tok.bg);
  frame.fills = bgPaint ? [bgPaint] : [];

  // Border Stroke + Figma Variable Binding
  if (scene.borderWidth && scene.borderWidth > 0) {
    const strokePaint = makeBoundPaintFromCss(scene.borderColor, tok.border);
    if (strokePaint) {
      frame.strokes = [strokePaint];
      frame.strokeWeight = scene.borderWidth;
    } else {
      frame.strokes = [];
    }
  } else {
    frame.strokes = [];
  }

  if (typeof scene.opacity === 'number') {
    frame.opacity = scene.opacity;
  }

  if (scene.hasShadow) {
    frame.effects = [{
      type: 'DROP_SHADOW',
      color: { r: 0, g: 0, b: 0, a: 0.12 },
      offset: { x: 0, y: 4 },
      radius: 12,
      spread: 0,
      visible: true,
      blendMode: 'NORMAL',
    }];
  }

  // Children Recursion
  const children = Array.isArray(scene.children) ? scene.children : [];
  for (const childScene of children) {
    const childNode = buildFigmaNodeFromDomScene(childScene, false);
    frame.appendChild(childNode);
  }

  // If container has no children (e.g. Switch Thumb or Swatch), preserve exact DOM width/height
  if (children.length === 0 && scene.width && scene.height) {
    frame.layoutMode = 'NONE';
    frame.resize(scene.width, scene.height);
  } else if (scene.justifyContent === 'space-between' && scene.width) {
    if (frame.layoutMode === 'HORIZONTAL') {
      frame.primaryAxisSizingMode = 'FIXED';
      frame.resize(scene.width, Math.max(frame.height, scene.height || 36));
    } else {
      frame.counterAxisSizingMode = 'FIXED';
      frame.resize(scene.width, frame.height);
    }
  }

  return frame;
}

// --- Idempotent component sync adapter -------------------------------------
// Identity comes from pluginData manifest ids (see manifestSync.ts for the
// planner). Updates rebuild variant internals in place on the existing
// component nodes, so the component set, its variant components, and every
// instance pointing at them keep their identity. Variants or components
// that disappear from the manifest/scenes are reported, never deleted.

function collectExistingFigmaComponents(): {
  existing: ExistingFigmaComponent[];
  nodeById: Record<string, ComponentSetNode | ComponentNode>;
} {
  const existing: ExistingFigmaComponent[] = [];
  const nodeById: Record<string, ComponentSetNode | ComponentNode> = {};
  const pages: PageNode[] = [];
  try {
    for (const child of figma.root.children) {
      if (child.type === 'PAGE') pages.push(child as PageNode);
    }
  } catch (e) {}
  if (pages.length === 0) pages.push(figma.currentPage);

  for (const page of pages) {
    let nodes: SceneNode[] = [];
    try {
      nodes = page.findAll(
        (node: SceneNode) =>
          node.type === 'COMPONENT_SET' ||
          (node.type === 'COMPONENT' && node.parent?.type !== 'COMPONENT_SET') ||
          // Instance-composition frames for local composite components.
          (node.type === 'FRAME' &&
            getPluginDataSafe(node, PLUGIN_DATA_KEYS.syncMode) === 'instances')
      );
    } catch (e) {
      continue;
    }
    for (const node of nodes) {
      const manifestId = getPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId);
      if (!manifestId && !node.name.startsWith('AtomSystem / ')) continue;
      existing.push({
        nodeId: node.id,
        name: node.name,
        manifestId: manifestId || null,
        fingerprint: getPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint) || null,
        isComponentSet: node.type === 'COMPONENT_SET',
        // Real variant names let the dry-run judge every design axis
        // against what is actually synced, not the capture defaults.
        variantNames:
          node.type === 'COMPONENT_SET'
            ? node.children.filter((c) => c.type === 'COMPONENT').map((c) => c.name)
            : undefined,
      });
      nodeById[node.id] = node as ComponentSetNode | ComponentNode;
    }
  }
  return { existing, nodeById };
}


/**
 * Ensures every registered slot has a `slot:<name>` host frame inside each
 * variant component, so composition assembly can place children inside
 * instances instead of the wrapper fallback. Idempotent: existing hosts
 * (any legacy spelling) are kept, missing ones are appended as empty
 * auto-layout frames. Returns how many hosts were created.
 */
function ensureSlotHostFrames(
  node: ComponentSetNode | ComponentNode,
  slots: string[] | undefined
): number {
  if (!slots || slots.length === 0) return 0;
  const variants: ComponentNode[] =
    node.type === 'COMPONENT_SET'
      ? (node.children.filter((c) => c.type === 'COMPONENT') as ComponentNode[])
      : [node as ComponentNode];
  let created = 0;
  for (const variant of variants) {
    let names: string[] = [];
    try {
      names = variant.findAll(() => true).map((n: SceneNode) => n.name);
    } catch (e) {}
    for (const spec of planSlotHostFrames(slots, names)) {
      if (spec.action !== 'create') continue;
      const host = figma.createFrame();
      host.name = spec.frameName;
      host.layoutMode = 'VERTICAL';
      host.primaryAxisSizingMode = 'AUTO';
      host.counterAxisSizingMode = 'AUTO';
      host.fills = [];
      host.strokes = [];
      try {
        variant.appendChild(host);
        created++;
      } catch (e) {
        host.remove();
      }
    }
  }
  return created;
}

function buildVariantComponents(setSpec: any): ComponentNode[] {
  const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
  const compNodes: ComponentNode[] = [];
  let colX = 0;
  let rowY = 0;
  let maxRowH = 0;
  let currentRowKey = variantScenes[0]?.gridRowKey;

  for (const vScene of variantScenes) {
    if (vScene.gridRowKey && vScene.gridRowKey !== currentRowKey) {
      currentRowKey = vScene.gridRowKey;
      colX = 0;
      rowY += maxRowH + 28;
      maxRowH = 0;
    }
    const compNode = buildFigmaNodeFromDomScene(vScene, true) as ComponentNode;
    compNode.x = colX;
    compNode.y = rowY;
    compNodes.push(compNode);
    colX += compNode.width + 24;
    if (compNode.height > maxRowH) maxRowH = compNode.height;
  }
  return compNodes;
}

/** Rebuilds `target`'s internals from a freshly built `source`, in place. */
function copyComponentInternals(target: ComponentNode, source: ComponentNode) {
  while (target.children.length > 0) {
    target.children[target.children.length - 1].remove();
  }
  target.layoutMode = source.layoutMode;
  if (source.layoutMode !== 'NONE') {
    target.primaryAxisSizingMode = source.primaryAxisSizingMode;
    target.counterAxisSizingMode = source.counterAxisSizingMode;
    target.primaryAxisAlignItems = source.primaryAxisAlignItems;
    target.counterAxisAlignItems = source.counterAxisAlignItems;
    target.itemSpacing = source.itemSpacing;
    target.paddingLeft = source.paddingLeft;
    target.paddingRight = source.paddingRight;
    target.paddingTop = source.paddingTop;
    target.paddingBottom = source.paddingBottom;
  }
  target.fills = source.fills;
  target.strokes = source.strokes;
  target.strokeWeight = source.strokeWeight;
  target.effects = source.effects;
  target.opacity = source.opacity;
  try {
    target.cornerRadius = source.cornerRadius;
  } catch (e) {}
  // Bound variables ride along with fills/strokes and node fields; copy the
  // node-level bindings (padding, gap, radius) explicitly.
  const bound = (source as any).boundVariables || {};
  for (const field of Object.keys(bound)) {
    const alias = bound[field];
    if (alias && alias.type === 'VARIABLE_ALIAS') {
      const variable = figma.variables.getVariableById(alias.id);
      if (variable) {
        try {
          (target as any).setBoundVariable(field, variable);
        } catch (e) {}
      }
    }
  }
  while (source.children.length > 0) {
    target.appendChild(source.children[0]);
  }
  if (source.layoutMode === 'NONE') {
    target.resize(source.width, source.height);
  }
  source.remove();
}

function updateExistingComponentNode(
  existingNode: ComponentSetNode | ComponentNode,
  setSpec: any,
  entry: ManifestSyncPlanEntry,
  manifest: AtomManifestLike | null,
  sceneHash: string
): { node: SceneNode; createdVariants: number; updatedVariants: number; retainedVariants: string[] } {
  const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
  const isSet = existingNode.type === 'COMPONENT_SET';
  const existingVariants: ComponentNode[] = isSet
    ? ((existingNode as ComponentSetNode).children.filter(
        (child) => child.type === 'COMPONENT'
      ) as ComponentNode[])
    : [existingNode as ComponentNode];

  const matchedIds = new Set<string>();
  const newComponents: ComponentNode[] = [];
  let updatedVariants = 0;

  for (const vScene of variantScenes) {
    const match = existingVariants.find(
      (variant) =>
        !matchedIds.has(variant.id) &&
        (variantNameMatches(variant.name, vScene.name, entry.figmaName) ||
          // A lone existing single component is this component's only
          // variant, whatever its scene was called last time.
          (!isSet && variantScenes.length === 1))
    );
    if (match) {
      matchedIds.add(match.id);
      const fresh = buildFigmaNodeFromDomScene(vScene, true) as ComponentNode;
      copyComponentInternals(match, fresh);
      match.name = vScene.name || match.name;
      updatedVariants++;
    } else {
      const created = buildFigmaNodeFromDomScene(vScene, true) as ComponentNode;
      newComponents.push(created);
    }
  }

  // Variants that vanished from the capture stay in the set (instances may
  // use them); they are reported back instead of being deleted.
  const retainedVariants = existingVariants
    .filter((variant) => !matchedIds.has(variant.id))
    .map((variant) => variant.name);

  let node: SceneNode = existingNode;
  if (isSet) {
    const set = existingNode as ComponentSetNode;
    for (const created of newComponents) {
      set.appendChild(created);
    }
    set.name = entry.figmaName;
    if (setSpec.description) set.description = setSpec.description;
  } else if (newComponents.length > 0 && variantScenes.length > 1) {
    // A legacy single component grows into a variant set, keeping the
    // original component (and its instances) as one of the variants.
    try {
      const parent = (existingNode.parent || figma.currentPage) as PageNode;
      node = figma.combineAsVariants(
        [existingNode as ComponentNode, ...newComponents],
        parent
      );
      node.name = entry.figmaName;
      if (setSpec.description) (node as ComponentSetNode).description = setSpec.description;
    } catch (e) {
      for (const created of newComponents) {
        created.name = `${entry.figmaName} (${created.name})`;
      }
      node = existingNode;
    }
  } else {
    // Single-component update: keep the established naming shape.
    const single = existingNode as ComponentNode;
    if (variantScenes.length === 1) {
      single.name = `${entry.figmaName} (${variantScenes[0].name || single.name})`;
    }
  }

  stampManifestData(
    node,
    entry.componentId,
    entry.fingerprint,
    manifest,
    sceneHash,
    variantNamesAfterSync(node, variantScenes)
  );
  return {
    node,
    createdVariants: newComponents.length,
    updatedVariants,
    retainedVariants,
  };
}

async function renderCapturedComponents(payload: any) {
  // Validate the manifest contract before touching the file at all.
  const manifest = requireValidManifest(payload);
  const sets = Array.isArray(payload?.sets) ? payload.sets : [];

  if (manifest) {
    const registered = new Set(manifest.components.map((c) => c.id));
    const unknown = sets
      .map((setSpec: any) => setSpec.componentId)
      .filter((id: string) => !registered.has(id));
    if (unknown.length > 0) {
      throw new Error(
        `manifest에 등록되지 않은 컴포넌트는 동기화할 수 없습니다: ${unknown.join(', ')}`
      );
    }
  }

  try {
    await figma.loadFontAsync({ family: "Inter", style: "Medium" });
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  } catch (e) {}

  // Ensure all Variables exist so setBoundVariable links every node properly
  const tokenSync = await syncAllTokens(payload);

  // Without a manifest (older studio), plan against a synthesized contract
  // from the requested sets so re-imports still adopt/update by identity
  // instead of duplicating; the next real manifest sync then updates them.
  const effectiveManifest: AtomManifestLike =
    manifest ??
    ({
      schemaVersion: 1,
      contentHash: '',
      tokens: { ids: [] },
      components: sets.map((setSpec: any) => ({
        id: setSpec.componentId,
        figma: { componentSetName: pascalCaseId(setSpec.componentId || 'Component') },
      })),
    } as AtomManifestLike);

  // Local composite components (origin 'local' with composedOf) sync
  // either as a frame of instances of their dependencies or as an
  // independent component set, per the UI choice. Dependencies are
  // ordered first so their sets exist before the composite frame.
  const compositeMode: CompositeSyncMode =
    payload?.compositeMode === 'component-set' ? 'component-set' : 'instances';
  const compositePlan = planCompositeSync(
    effectiveManifest,
    sets.map((setSpec: any) => setSpec.componentId),
    compositeMode
  );
  if (compositePlan.errors.length > 0) {
    throw new Error(compositePlan.errors.join('; '));
  }
  const compositeEntryById: Record<string, (typeof compositePlan.entries)[number]> = {};
  for (const entry of compositePlan.entries) compositeEntryById[entry.componentId] = entry;
  const setSpecById: Record<string, any> = {};
  for (const setSpec of sets) setSpecById[setSpec.componentId] = setSpec;
  const orderedSets = compositePlan.entries
    .map((entry) => setSpecById[entry.componentId])
    .filter(Boolean);

  const { existing, nodeById } = collectExistingFigmaComponents();
  const plan = planManifestSync(
    effectiveManifest,
    existing,
    sets.map((setSpec: any) => setSpec.componentId)
  );
  const entryById: Record<string, ManifestSyncPlanEntry> = {};
  for (const entry of plan.entries) entryById[entry.componentId] = entry;

  const createdNodes: SceneNode[] = [];
  const retainedVariants: string[] = [];
  const counts = { created: 0, updated: 0, unchanged: 0, adopted: 0 };
  let slotHostsCreated = 0;
  const slotsById: Record<string, string[] | undefined> = {};
  for (const c of effectiveManifest.components) slotsById[c.id] = c.slots;
  let totalVariants = 0;

  // New sets go below whatever AtomSystem content is already on this page.
  let setPosY = 0;
  for (const node of Object.values(nodeById)) {
    if (node.parent === figma.currentPage) {
      setPosY = Math.max(setPosY, node.y + node.height + 100);
    }
  }

  const syncedNodeByManifestId: Record<string, SceneNode> = {};
  for (const node of existing) {
    if (node.manifestId && nodeById[node.nodeId]) {
      syncedNodeByManifestId[node.manifestId] = nodeById[node.nodeId] as SceneNode;
    }
  }
  let compositeFrames = 0;
  const batchPlan = planBatchSync<{ componentId: string; setSpec: any }>(
    orderedSets.map((setSpec: any) => ({ componentId: setSpec.componentId, setSpec })),
    {
      batchSize: typeof payload?.batchSize === 'number' ? payload.batchSize : undefined,
      completedIds: Array.isArray(payload?.completedIds) ? payload.completedIds : undefined,
    }
  );
  const batchSummary = await runBatchSync(batchPlan, async ({ setSpec }): Promise<BatchItemStatus> => {
    const entry = entryById[setSpec.componentId];
    const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
    totalVariants += variantScenes.length;
    if (!entry) return 'unchanged';
    const sceneHash = sha256Hex(canonicalStringify(variantScenes));
    let existingNode = entry.existingNodeId ? nodeById[entry.existingNodeId] : null;
    const compositeEntryPre = compositeEntryById[setSpec.componentId];
    if (
      compositeEntryPre &&
      existingNode &&
      ((compositeEntryPre.mode === 'instances' &&
        (existingNode as SceneNode).type !== 'FRAME') ||
        (compositeEntryPre.mode === 'component-set' &&
          (existingNode as SceneNode).type === 'FRAME'))
    ) {
      // The composite was synced in the other mode before: replace the
      // old node instead of leaving a duplicate or the wrong node kind.
      (existingNode as SceneNode).remove();
      delete syncedNodeByManifestId[entry.componentId];
      existingNode = null;
    }

    const compositeEntry = compositeEntryById[setSpec.componentId];
    if (compositeEntry?.mode === 'instances') {
      const missing = compositeEntry.dependencies.filter(
        (dep) => !syncedNodeByManifestId[dep]
      );
      if (missing.length > 0) {
        throw new Error(
          `${setSpec.componentId} composedOf 의존 컴포넌트가 Figma에 없습니다: ${missing.join(', ')} — 함께 선택해 동기화하세요`
        );
      }
      let frame: FrameNode | null =
        existingNode && (existingNode as SceneNode).type === 'FRAME'
          ? (existingNode as unknown as FrameNode)
          : null;
      const frameExisted = Boolean(frame);
      if (
        frame &&
        entry.action === 'unchanged' &&
        frame.children.filter((c) => c.type === 'INSTANCE' || c.type === 'FRAME').length ===
          compositeEntry.dependencies.length
      ) {
        stampManifestData(frame, entry.componentId, entry.fingerprint, manifest, sceneHash, undefined, 'instances');
        counts.unchanged++;
        createdNodes.push(frame);
        syncedNodeByManifestId[entry.componentId] = frame;
        return 'unchanged';
      }
      if (!frame) {
        frame = figma.createFrame();
        frame.x = 0;
        frame.y = setPosY;
        figma.currentPage.appendChild(frame);
      }
      frame.name = entry.figmaName;
      frame.layoutMode = 'VERTICAL';
      frame.itemSpacing = 16;
      frame.paddingTop = 16;
      frame.paddingBottom = 16;
      frame.paddingLeft = 16;
      frame.paddingRight = 16;
      frame.primaryAxisSizingMode = 'AUTO';
      frame.counterAxisSizingMode = 'AUTO';
      for (const child of [...frame.children]) {
        child.remove();
      }
      for (const dep of compositeEntry.dependencies) {
        const depNode = syncedNodeByManifestId[dep] as
          | ComponentSetNode
          | ComponentNode
          | FrameNode;
        if (depNode.type === 'FRAME') {
          // Nested local composite synced as an instance frame: it has
          // no createInstance, so embed a clone of its composition.
          frame.appendChild(depNode.clone());
          continue;
        }
        const mainComponent =
          depNode.type === 'COMPONENT_SET' ? depNode.defaultVariant : depNode;
        frame.appendChild(mainComponent.createInstance());
      }
      if (!frameExisted) setPosY += frame.height + 100;
      stampManifestData(frame, entry.componentId, entry.fingerprint, manifest, sceneHash, undefined, 'instances');
      compositeFrames++;
      if (frameExisted) counts.updated++;
      else counts.created++;
      createdNodes.push(frame);
      syncedNodeByManifestId[entry.componentId] = frame;
      return frameExisted ? 'updated' : 'created';
    }

    if (existingNode && entry.action !== 'create') {
      const storedSceneHash = getPluginDataSafe(existingNode, PLUGIN_DATA_KEYS.sceneHash);
      if (entry.action === 'unchanged' && storedSceneHash === sceneHash) {
        // Same manifest fingerprint and same captured scenes: no rebuild,
        // no duplicate. Just refresh the sync stamps.
        stampManifestData(
          existingNode,
          entry.componentId,
          entry.fingerprint,
          manifest,
          sceneHash,
          variantNamesAfterSync(existingNode, variantScenes),
          compositeEntry ? 'component-set' : undefined
        );
        slotHostsCreated += ensureSlotHostFrames(existingNode, slotsById[entry.componentId]);
        counts.unchanged++;
        createdNodes.push(existingNode);
        syncedNodeByManifestId[entry.componentId] = existingNode as SceneNode;
        return 'unchanged';
      }
      const result = updateExistingComponentNode(existingNode, setSpec, entry, manifest, sceneHash);
      slotHostsCreated += ensureSlotHostFrames(result.node as ComponentSetNode | ComponentNode, slotsById[entry.componentId]);
      counts.updated++;
      if (entry.adopt) counts.adopted++;
      for (const name of result.retainedVariants) {
        retainedVariants.push(`${entry.componentId}: ${name}`);
      }
      createdNodes.push(result.node);
      syncedNodeByManifestId[entry.componentId] = result.node;
      return 'updated';
    }

    const compNodes = buildVariantComponents(setSpec);
    if (compNodes.length > 1) {
      const componentSet = figma.combineAsVariants(compNodes, figma.currentPage);
      componentSet.name = entry.figmaName;
      componentSet.description = setSpec.description || '';
      componentSet.x = 0;
      componentSet.y = setPosY;
      setPosY += componentSet.height + 100;
      stampManifestData(
        componentSet,
        entry.componentId,
        entry.fingerprint,
        manifest,
        sceneHash,
        variantNamesAfterSync(componentSet, variantScenes),
        compositeEntry ? 'component-set' : undefined
      );
      slotHostsCreated += ensureSlotHostFrames(componentSet, slotsById[entry.componentId]);
      createdNodes.push(componentSet);
      syncedNodeByManifestId[entry.componentId] = componentSet;
      counts.created++;
    } else if (compNodes.length === 1) {
      const single = compNodes[0];
      single.name = `${entry.figmaName} (${single.name})`;
      single.x = 0;
      single.y = setPosY;
      setPosY += single.height + 60;
      stampManifestData(
        single,
        entry.componentId,
        entry.fingerprint,
        manifest,
        sceneHash,
        variantNamesAfterSync(single, variantScenes),
        compositeEntry ? 'component-set' : undefined
      );
      slotHostsCreated += ensureSlotHostFrames(single, slotsById[entry.componentId]);
      createdNodes.push(single);
      syncedNodeByManifestId[entry.componentId] = single;
      counts.created++;
    }
    return 'created';
  }, (done, total) => {
    figma.ui.postMessage({
      type: 'BATCH_SYNC_PROGRESS',
      payload: { done, total, line: formatBatchProgressLine(done, total) },
    });
  });

  if (createdNodes.length > 0) {
    figma.currentPage.selection = createdNodes.filter(
      (node) => node.parent === figma.currentPage
    );
    if (figma.currentPage.selection.length > 0) {
      figma.viewport.scrollAndZoomIntoView(figma.currentPage.selection as SceneNode[]);
    }
  }

  const removedComponents = manifest
    ? plan.entries
        .filter((entry) => entry.action === 'removed-report')
        .map((entry) => ({ componentId: entry.componentId, figmaName: entry.figmaName }))
    : [];

  return {
    setsCount: createdNodes.length,
    variantCount: totalVariants,
    created: counts.created,
    updated: counts.updated,
    unchanged: counts.unchanged,
    adopted: counts.adopted,
    slotHostsCreated,
    compositeFrames,
    compositeMode,
    removedComponents,
    retainedVariants,
    removedVariables: tokenSync.removedVariables,
    batch: {
      complete: batchSummary.complete,
      failures: batchSummary.failures,
      completedIds: batchSummary.completedIds,
      skippedIds: batchPlan.skippedIds,
    },
    manifestContentHash: manifest?.contentHash ?? null,
  };
}

// ============================================================================
// 4. NODE INSPECTOR (Debug JSON Export)
// ============================================================================
function inspectNode(node: SceneNode): any {
  const result: any = {
    id: node.id,
    name: node.name,
    type: node.type,
    width: node.width,
    height: node.height,
  };

  if ('layoutMode' in node) {
    result.layoutMode = node.layoutMode;
    result.paddingTop = node.paddingTop;
    result.paddingRight = node.paddingRight;
    result.paddingBottom = node.paddingBottom;
    result.paddingLeft = node.paddingLeft;
    result.itemSpacing = node.itemSpacing;
  }

  if ('cornerRadius' in node) {
    result.cornerRadius = node.cornerRadius;
  }

  if ('boundVariables' in node) {
    result.boundVariables = (node as any).boundVariables;
  }

  if ('fills' in node && Array.isArray(node.fills)) {
    result.fills = node.fills.map((f: any) => {
      if (f.type === 'SOLID') {
        const hex = ((1 << 24) + (Math.round(f.color.r * 255) << 16) + (Math.round(f.color.g * 255) << 8) + Math.round(f.color.b * 255)).toString(16).slice(1);
        return { type: f.type, color: `#${hex}`, boundVariable: f.boundVariables?.color };
      }
      return { type: f.type };
    });
  }

  if ('strokes' in node && Array.isArray(node.strokes)) {
    result.strokes = node.strokes.map((s: any) => {
      if (s.type === 'SOLID') {
        const hex = ((1 << 24) + (Math.round(s.color.r * 255) << 16) + (Math.round(s.color.g * 255) << 8) + Math.round(s.color.b * 255)).toString(16).slice(1);
        return { type: s.type, color: `#${hex}`, boundVariable: s.boundVariables?.color };
      }
      return { type: s.type };
    });
  }

  if ('children' in node && (node as any).children) {
    result.children = (node as any).children.map((child: SceneNode) => inspectNode(child));
  }

  return result;
}

// ============================================================================
// 5. LIVE TOKEN & COMPONENT BINDING UPDATERS
// ============================================================================
async function updateTokenValue(payload: {
  tokenId: string;
  value: string;
  category: string;
  name?: string;
}) {
  const { tokenId, value, category, name } = payload;
  const isColor = category === 'color' || value.trim().startsWith('#') || value.trim().startsWith('rgb');
  const varName = tokenIdToFigmaVarName(tokenId, category);

  let v = findVariableByTokenId(tokenId, category);
  let primCollection = figma.variables.getLocalVariableCollections().find((c: any) => c.name === "1. AtomSystem Primitives");
  if (!primCollection) {
    primCollection = figma.variables.createVariableCollection("1. AtomSystem Primitives");
    primCollection.renameMode(primCollection.modes[0].modeId, "Value");
  }

  if (!v) {
    const type: VariableResolvedDataType = isColor ? 'COLOR' : 'FLOAT';
    const scopes: VariableScope[] = isColor
      ? ['ALL_FILLS', 'STROKE_COLOR']
      : category === 'radius'
      ? ['CORNER_RADIUS']
      : category === 'typography'
      ? ['FONT_SIZE', 'FONT_WEIGHT']
      : ['GAP', 'WIDTH_HEIGHT'];
    v = figma.variables.createVariable(varName, primCollection, type);
    if (name) v.description = name;
    try { v.scopes = scopes; } catch (e) {}
    registerVarAlias([tokenId, varName], v, value);
  }

  const col = figma.variables.getVariableCollectionById(v.variableCollectionId) || primCollection;
  const modeId = col.modes[0].modeId;

  if (v.resolvedType === 'COLOR') {
    const rgba = parseCssColor(value);
    if (!rgba) throw new Error(`유효하지 않은 색상 값입니다: ${value}`);
    v.setValueForMode(modeId, { r: rgba.r, g: rgba.g, b: rgba.b });
    resolvedValuesMap[tokenId] = value;
  } else if (v.resolvedType === 'FLOAT') {
    const px = parsePixel(value);
    if (px === null) throw new Error(`유효하지 않은 숫자/px 값입니다: ${value}`);
    v.setValueForMode(modeId, px);
    resolvedValuesMap[tokenId] = px;
  }

  return { tokenId, varName: v.name, value };
}

async function updateSemanticToken(payload: {
  key: string;
  tokenId: string;
  paletteId: string;
  paletteValue: string;
  themeName?: string;
}) {
  const { key, tokenId, paletteId, paletteValue, themeName } = payload;
  const collections = figma.variables.getLocalVariableCollections();
  let semCollection = collections.find((c: any) => c.name === "2. AtomSystem Semantic");
  if (!semCollection) {
    semCollection = figma.variables.createVariableCollection("2. AtomSystem Semantic");
  }

  const semVarName = `color/${key}/default`;
  let semVar = findVariableByTokenId(tokenId, 'color') ||
    figma.variables.getLocalVariables().find((v: any) => v.name === semVarName && v.variableCollectionId === semCollection!.id) ||
    null;

  if (!semVar) {
    semVar = figma.variables.createVariable(semVarName, semCollection, 'COLOR');
    try { semVar.scopes = ['ALL_FILLS', 'STROKE_COLOR']; } catch (e) {}
    registerVarAlias([tokenId, semVarName], semVar, paletteValue);
  }

  const targetMode = (themeName && semCollection.modes.find((m: any) => m.name === themeName)) || semCollection.modes[0];
  const targetPrim = findVariableByTokenId(paletteId, 'color');

  if (targetPrim) {
    semVar.setValueForMode(targetMode.modeId, figma.variables.createVariableAlias(targetPrim));
  } else {
    const rgba = parseCssColor(paletteValue);
    if (rgba) {
      semVar.setValueForMode(targetMode.modeId, { r: rgba.r, g: rgba.g, b: rgba.b });
    }
  }
  resolvedValuesMap[tokenId] = paletteValue;

  return { tokenId, paletteId, varName: semVar.name };
}

function collectMatchingVariantNodes(componentId: string, variableId: string): ComponentNode[] {
  const pascalName = componentId
    .split('-')
    .map((s: string) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
  const setTargetName = `AtomSystem / ${pascalName}`;
  const singlePrefix = `AtomSystem / ${componentId} (`;
  const varMatcher = new RegExp(`(^|,\\s*)Variable=${variableId}(,|$)`);

  const matches: ComponentNode[] = [];
  const visit = (node: BaseNode) => {
    if (
      node.type === 'COMPONENT_SET' &&
      (node.name === setTargetName ||
        getPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId) === componentId)
    ) {
      for (const child of node.children) {
        if (child.type === 'COMPONENT' && varMatcher.test(child.name)) {
          matches.push(child);
        }
      }
      return;
    }
    if (node.type === 'COMPONENT' && (node.name.startsWith(singlePrefix) || varMatcher.test(node.name))) {
      if (
        node.parent?.type !== 'COMPONENT_SET' ||
        node.parent.name === setTargetName ||
        getPluginDataSafe(node.parent, PLUGIN_DATA_KEYS.manifestId) === componentId
      ) {
        if (varMatcher.test(node.name)) matches.push(node);
      }
    }
    if ('children' in node) {
      for (const ch of (node as ChildrenMixin).children) {
        visit(ch);
      }
    }
  };

  visit(figma.currentPage);
  return matches;
}

async function updateComponentBinding(payload: {
  componentId: string;
  variableId: string;
  propKey: string;
  tokenId: string;
  value: string;
}) {
  const { componentId, variableId, propKey, tokenId, value } = payload;
  const variants = collectMatchingVariantNodes(componentId, variableId);
  let updatedCount = 0;

  for (const comp of variants) {
    const isHover = comp.name.includes('Status=hover');
    const isFocus = comp.name.includes('Status=focus');
    const isOutlineOrGhost = /Type=(outline|ghost|link)/i.test(comp.name);

    if (propKey === 'background' || propKey === 'activeBackground') {
      const targetNode = componentId === 'switch'
        ? (comp.findOne((n: SceneNode) => n.name === 'SwitchTrack') || comp)
        : comp;
      if ('fills' in targetNode && (!isHover || propKey === 'activeBackground') && !isOutlineOrGhost) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          (targetNode as any).fills = [paint];
          updatedCount++;
        }
      } else if (isOutlineOrGhost && propKey === 'background') {
        // Outline/Ghost uses background token for text & border
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          comp.findAll((n: SceneNode) => n.type === 'TEXT').forEach((tn: any) => {
            tn.fills = [paint];
          });
          if (Array.isArray(comp.strokes) && comp.strokes.length > 0) {
            comp.strokes = [paint];
          }
          updatedCount++;
        }
      }
    } else if (propKey === 'hoverBackground') {
      if (isHover && !isOutlineOrGhost) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          comp.fills = [paint];
          updatedCount++;
        }
      }
    } else if (propKey === 'thumbColor') {
      const thumb = comp.findOne((n: SceneNode) => n.name === 'Thumb');
      if (thumb && 'fills' in thumb) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          (thumb as any).fills = [paint];
          updatedCount++;
        }
      }
    } else if (propKey === 'borderColor' || propKey === 'focusBorderColor') {
      const shouldApply = propKey === 'focusBorderColor' ? isFocus : !isFocus;
      if (shouldApply && Array.isArray(comp.strokes) && comp.strokes.length > 0) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          comp.strokes = [paint];
          updatedCount++;
        }
      }
    } else if (propKey === 'textColor') {
      if (!isOutlineOrGhost) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          const textNodes = comp.findAll((n: SceneNode) => n.type === 'TEXT');
          if (textNodes.length > 0) {
            (textNodes[0] as TextNode).fills = [paint];
            updatedCount++;
          }
        }
      }
    } else if (propKey === 'borderRadius') {
      const px = parsePixel(value);
      if (px !== null && comp.cornerRadius !== 9999) {
        bindFloatProp(comp, 'cornerRadius', px, tokenId);
        bindFloatProp(comp, 'topLeftRadius', px, tokenId);
        bindFloatProp(comp, 'topRightRadius', px, tokenId);
        bindFloatProp(comp, 'bottomLeftRadius', px, tokenId);
        bindFloatProp(comp, 'bottomRightRadius', px, tokenId);
        updatedCount++;
      }
    } else if (propKey === 'paddingX' || propKey === 'padding') {
      const px = parsePixel(value);
      if (px !== null) {
        bindFloatProp(comp, 'paddingLeft', px, tokenId);
        bindFloatProp(comp, 'paddingRight', px, tokenId);
        if (propKey === 'padding') {
          bindFloatProp(comp, 'paddingTop', px, tokenId);
          bindFloatProp(comp, 'paddingBottom', px, tokenId);
        }
        updatedCount++;
      }
    } else if (propKey === 'paddingY') {
      const px = parsePixel(value);
      if (px !== null) {
        bindFloatProp(comp, 'paddingTop', px, tokenId);
        bindFloatProp(comp, 'paddingBottom', px, tokenId);
        updatedCount++;
      }
    }
  }

  return { componentId, variableId, propKey, tokenId, updatedCount };
}

function rgbaToHex(c: { r: number; g: number; b: number; a?: number }): string {
  const toHex = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, '0');
  const hex = `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
  if (c.a !== undefined && c.a < 0.999) {
    return `${hex}${toHex(c.a)}`;
  }
  return hex;
}

function figmaPrimNameToTokenId(name: string): { id: string; category: 'color' | 'spacing' | 'radius' | 'typography' } | null {
  if (name === 'color/neutral/white') return { id: '--atom-palette-white', category: 'color' };
  if (name === 'color/neutral/black') return { id: '--atom-palette-black', category: 'color' };
  if (name.startsWith('color/')) {
    return {
      id: `--atom-palette-${name.slice('color/'.length).replace(/\//g, '-')}`,
      category: 'color',
    };
  }
  if (name.startsWith('spacing/')) {
    const key = name.slice('spacing/'.length).replace(/\//g, '-');
    return {
      id: /^\d+$/.test(key) ? `--atom-space-${key}` : `--atom-${key}`,
      category: 'spacing',
    };
  }
  if (name.startsWith('radius/')) {
    return {
      id: `--atom-radius-${name.slice('radius/'.length).replace(/\//g, '-')}`,
      category: 'radius',
    };
  }
  if (name.startsWith('typography/weight/')) {
    return {
      id: `--atom-font-weight-${name.slice('typography/weight/'.length).replace(/\//g, '-')}`,
      category: 'typography',
    };
  }
  if (name.startsWith('typography/size/')) {
    return {
      id: `--atom-typography-${name.slice('typography/size/'.length).replace(/\//g, '-')}`,
      category: 'typography',
    };
  }
  return null;
}

async function exportFigmaVariables() {
  const collections = figma.variables.getLocalVariableCollections();
  const localVars = figma.variables.getLocalVariables();
  const varById: Record<string, Variable> = {};
  for (const v of localVars) {
    varById[v.id] = v;
  }

  const primCol = collections.find((c: VariableCollection) => c.name === '1. AtomSystem Primitives') || collections[0];
  const semCol = collections.find((c: VariableCollection) => c.name === '2. AtomSystem Semantic');

  const paletteUpdates: Array<{ id: string; name: string; category: string; value: string; description?: string }> = [];
  const dtcgPalette: Record<string, any> = {};

  if (primCol) {
    const modeId = primCol.modes[0]?.modeId;
    const primVars = localVars.filter((v: Variable) => v.variableCollectionId === primCol.id);
    for (const v of primVars) {
      const mapped = figmaPrimNameToTokenId(v.name);
      if (!mapped || !modeId) continue;
      const raw = v.valuesByMode[modeId];
      let cssVal = '';
      if (v.resolvedType === 'COLOR' && raw && typeof raw === 'object' && 'r' in raw) {
        cssVal = rgbaToHex(raw as RGBA);
      } else if (v.resolvedType === 'FLOAT' && typeof raw === 'number') {
        cssVal = v.name.startsWith('typography/weight/') ? String(raw) : `${raw}px`;
      }
      if (!cssVal) continue;
      paletteUpdates.push({
        id: mapped.id,
        name: v.description || v.name,
        category: mapped.category,
        value: cssVal,
        description: v.description || undefined,
      });
      dtcgPalette[mapped.id] = {
        $type: mapped.category === 'color' ? 'color' : 'dimension',
        $value: cssVal,
        ...(v.description ? { $description: v.description } : {}),
      };
    }
  }

  const semanticUpdates: Record<string, { default?: string; hover?: string; subtle?: string }> = {};
  const modeOverridesByName: Record<string, Record<string, string>> = {};

  if (semCol) {
    const semVars = localVars.filter((v: Variable) => v.variableCollectionId === semCol.id);
    const defaultModeId = semCol.modes[0]?.modeId;

    for (const v of semVars) {
      const parts = v.name.split('/'); // color/<key>/<state>
      if (parts[0] !== 'color' || parts.length < 3) continue;
      const key = parts[1];
      const state = parts[2] as 'default' | 'hover' | 'subtle';

      for (const mode of semCol.modes) {
        const raw = v.valuesByMode[mode.modeId];
        let resolvedPalId = '';
        if (raw && typeof raw === 'object' && 'type' in raw && (raw as VariableAlias).type === 'VARIABLE_ALIAS') {
          const targetVar = varById[(raw as VariableAlias).id];
          if (targetVar) {
            const mappedTarget = figmaPrimNameToTokenId(targetVar.name);
            if (mappedTarget) resolvedPalId = mappedTarget.id;
          }
        } else if (raw && typeof raw === 'object' && 'r' in raw) {
          resolvedPalId = rgbaToHex(raw as RGBA);
        }
        if (!resolvedPalId) continue;

        if (mode.modeId === defaultModeId && (state === 'default' || state === 'hover' || state === 'subtle')) {
          semanticUpdates[key] = semanticUpdates[key] || {};
          semanticUpdates[key][state] = resolvedPalId;
        }
        if (state === 'default') {
          modeOverridesByName[mode.name] = modeOverridesByName[mode.name] || {};
          modeOverridesByName[mode.name][key] = resolvedPalId;
        }
      }
    }
  }

  return {
    paletteCount: paletteUpdates.length,
    semanticCount: Object.keys(semanticUpdates).length,
    modesCount: semCol ? semCol.modes.length : (primCol ? 1 : 0),
    paletteUpdates,
    semanticUpdates,
    modeOverridesByName,
    dtcgDocument: {
      $schema: 'https://design-tokens.github.io/community-group/format/',
      exportedFrom: 'AtomSystem Studio for Figma',
      exportedAt: new Date().toISOString(),
      palette: dtcgPalette,
      semantic: semanticUpdates,
      themes: modeOverridesByName,
    },
  };
}

// ============================================================================
// 5b. CONVERSATIONAL COMPOSITION PLAN ASSEMBLY
// ============================================================================
// The AI conversation emits a structured design request; the pure core in
// compositionPlan.ts validates it against the manifest (registered
// component ids/props/variants/token refs only). Assembly instantiates the
// already-synced component sets — it never draws freeform layers and never
// invents a component that has not been synced. If validation fails or any
// component is missing from the file, nothing is created (atomic refusal)
// and the report explains exactly what to fix or sync first.

function pickVariantComponent(
  node: ComponentSetNode | ComponentNode,
  step: AssemblyStep
): { component: ComponentNode; designMatched: boolean; stateMatched: boolean } {
  const stateGroups = figmaStateVariantGroups(step);
  if (node.type !== 'COMPONENT_SET') {
    return { component: node, designMatched: true, stateMatched: stateGroups.length === 0 };
  }
  const children = node.children.filter((c) => c.type === 'COMPONENT') as ComponentNode[];
  if (children.length === 0) {
    return { component: node.defaultVariant, designMatched: false, stateMatched: stateGroups.length === 0 };
  }
  const names = children.map((c) => c.name);
  const design = {
    variant: step.variant ?? undefined, type: step.type ?? undefined,
    status: step.status ?? undefined, size: step.size ?? undefined,
  };
  // Design axes and state are reported separately: a set without a
  // state variant still instantiates the right design variant, and a
  // set missing both must warn about both — the combined match flag
  // used to suppress the design warning whenever the state missed.
  const { index, designMatched, stateMatched } = pickFigmaVariant(names, {
    ...design,
    state: stateGroups,
  });
  const component = children[index] ?? node.defaultVariant;
  return { component, designMatched, stateMatched };
}

async function setTextNodeCharacters(textNode: TextNode, text: string): Promise<boolean> {
  try {
    const font = textNode.fontName as FontName;
    if (font && font.family) await figma.loadFontAsync(font);
    textNode.characters = text;
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Write the plan's copy props (label/title/placeholder…) and children
 * text into the instance's text nodes. planFigmaTextWrites reserves
 * each named layer for its prop before children text takes a layer, so
 * title + body copy cannot overwrite each other. Anything that cannot
 * be placed — structured data, state, form wiring, or copy with no
 * matching text layer — is reported as a warning naming the prop and
 * its value, so the designer sees exactly what still needs hand-editing
 * instead of receiving a silently emptied shell.
 */
async function applyInstanceContentProps(
  instance: InstanceNode,
  step: AssemblyStep,
  warnings: string[]
) {
  const textNodes = instance.findAll((n: SceneNode) => n.type === 'TEXT') as TextNode[];
  const planned = planFigmaTextWrites(
    step,
    textNodes.map((n) => ({ id: n.id, name: n.name }))
  );
  // Planned layers stay reserved for structured sequences below even
  // when a write fails: their characters still hold the synced copy.
  const used = new Set<string>(planned.writes.map((w) => w.nodeId));
  const warnUnplaced = (prop: string, value: string) =>
    warnings.push(
      prop === 'children'
        ? `${step.path} (${step.componentId}): text "${value}" has no writable text layer in the synced component; set it manually in Figma`
        : `${step.path} (${step.componentId}): content prop "${prop}"="${value}" has no matching text layer in the synced component; set it manually in Figma`
    );
  for (const { prop, value, nodeId } of planned.writes) {
    const target = textNodes.find((n) => n.id === nodeId);
    if (!target || !(await setTextNodeCharacters(target, value))) {
      warnUnplaced(prop, value);
    }
  }
  for (const { prop, value } of planned.unwritten) warnUnplaced(prop, value);
  // Structured labels (stepper stages, table cells, nav items…) write
  // into the instance's label layers in document order, but only when
  // they line up exactly; a count mismatch stays a manual warning
  // below instead of shifting content into the wrong layers.
  const appliedStructured = new Set<string>();
  for (const sequence of figmaStructuredTextSequences(step)) {
    const candidates = textNodes.filter((n) => !used.has(n.id));
    const slots = matchFigmaTextSequence(
      sequence.labels,
      candidates.map((n) => n.characters)
    );
    if (!slots) continue;
    let allWritten = true;
    for (let i = 0; i < slots.length; i += 1) {
      const target = candidates[slots[i]];
      if (await setTextNodeCharacters(target, sequence.labels[i])) {
        used.add(target.id);
      } else {
        allWritten = false;
      }
    }
    if (allWritten) sequence.props.forEach((p) => appliedStructured.add(p));
  }
  for (const prop of [
    ...unappliedFigmaContentProps(step),
    // Attempted structured labels whose layers did not line up stay
    // manual; only a fully written sequence counts as applied.
    ...attemptedFigmaContentProps(step).filter(
      (p) => !appliedStructured.has(p) && !figmaStateVariantProps(step).includes(p)
    ),
  ]) {
    if (prop === 'children') {
      warnUnplaced('children', step.text ?? '');
    } else {
      warnings.push(
        `${step.path} (${step.componentId}): content prop "${prop}"=${JSON.stringify(step.contentProps[prop])} is not applied to the Figma instance automatically; set it manually in Figma`
      );
    }
  }
}

/**
 * Token-bound background fill for a validated backgroundToken. A token
 * whose variable is not in this Figma file (tokens not synced yet, or
 * a semantic token token-sync never creates, e.g. --atom-bg-surface)
 * used to become a transparent fill with no trace; warn instead so the
 * designer knows the background still needs their hand.
 */
function backgroundPaints(
  tokenId: string | undefined,
  warn?: (message: string) => void
): Paint[] {
  if (!tokenId) return [];
  const variable = findVariableByTokenId(tokenId, 'color');
  if (!variable || variable.resolvedType !== 'COLOR') {
    warn?.(
      `layout.backgroundToken=${JSON.stringify(tokenId)}: layout token variable ` +
        `${variable ? `is ${variable.resolvedType}, not COLOR` : 'not found in this Figma file'}; ` +
        'sync tokens first or set the background manually in Figma'
    );
    return [];
  }
  const paint: SolidPaint = { type: 'SOLID', color: { r: 1, g: 1, b: 1 } };
  try {
    return [figma.variables.setBoundVariableForPaint(paint, 'color', variable)];
  } catch (e) {
    warn?.(
      `layout.backgroundToken=${JSON.stringify(tokenId)}: layout token variable could not be bound; ` +
        'set the background manually in Figma'
    );
    return [];
  }
}

/**
 * Write a plan node's layout (direction/gap/padding/align/justify/
 * background/radius) onto an auto-layout frame — the slot host inside
 * a synced instance, or the wrapper fallback. Without this the layout
 * only ever reached the wrapper path, so a card whose children
 * slot-placed cleanly silently kept the component's default spacing
 * in Figma. Every layout token that cannot bind (variable missing,
 * wrong type, bind rejected) warns once per prop instead of leaving
 * the frame at its defaults behind a complete-looking report.
 */
function applyLayoutToFrame(
  frame: FrameNode,
  layout: Record<string, string>,
  clearBackground = false,
  warn?: (message: string) => void
) {
  frame.layoutMode = layout.direction === 'horizontal' ? 'HORIZONTAL' : 'VERTICAL';
  const alignment = figmaAutoLayoutAlignment(layout);
  frame.primaryAxisAlignItems = alignment.primaryAxisAlignItems;
  frame.counterAxisAlignItems = alignment.counterAxisAlignItems;
  if (layout.backgroundToken || clearBackground) {
    frame.fills = backgroundPaints(layout.backgroundToken, warn);
  }
  for (const binding of figmaLayoutTokenBindings(layout)) {
    if (binding.prop === 'backgroundToken') continue; // handled as paint above
    const variable = findVariableByTokenId(binding.tokenId);
    if (!variable || variable.resolvedType !== binding.resolvedType) {
      warn?.(
        `layout.${binding.prop}=${JSON.stringify(binding.tokenId)}: layout token variable ` +
          `${variable ? `is ${variable.resolvedType}, not ${binding.resolvedType}` : 'not found in this Figma file'}; ` +
          'sync tokens first or set it manually in Figma'
      );
      continue;
    }
    let bound = true;
    for (const field of binding.fields) {
      try {
        (frame as any).setBoundVariable(field, variable);
      } catch (e) {
        bound = false;
      }
    }
    if (!bound) {
      warn?.(
        `layout.${binding.prop}=${JSON.stringify(binding.tokenId)}: layout token variable could not be bound; ` +
          'set it manually in Figma'
      );
    }
  }
  if (alignment.stretchChildren) {
    for (const child of frame.children) {
      try {
        (child as any).layoutAlign = 'STRETCH';
      } catch (e) {}
    }
  }
}


/**
 * Plan visibility: a hidden node (conditional banner, closed-state
 * content) must arrive hidden in Figma too, not as a visible instance
 * the designer has to hand-hide. Applies to whichever node assembly
 * returns — the instance itself or its wrapper frame, whose unplaced
 * children would otherwise stay visible.
 */
function applyPlanVisibility<T extends SceneNode>(node: T, step: AssemblyStep): T {
  if (step.contentProps.hidden === true) node.visible = false;
  return node;
}

async function assembleCompositionNode(
  node: CompositionNode,
  stepByPath: Record<string, AssemblyStep>,
  nodeById: Record<string, ComponentSetNode | ComponentNode>,
  path: string,
  warnings: string[]
): Promise<SceneNode> {
  const step = stepByPath[path];
  const source = nodeById[step.existingNodeId as string];
  const { component, designMatched, stateMatched } = pickVariantComponent(source, step);
  if (!designMatched) {
    warnings.push(
      `${path} (${step.componentId}): no synced variant matches variant=${step.variant ?? '-'} type=${step.type ?? '-'} status=${step.status ?? '-'} size=${step.size ?? '-'}; used "${component.name}"`
    );
  }
  if (!stateMatched) {
    for (const prop of figmaStateVariantProps(step)) {
      warnings.push(
        `${path} (${step.componentId}): content prop "${prop}"=${JSON.stringify(step.contentProps[prop])} has no matching state variant in the synced component; set it manually in Figma`
      );
    }
  }
  const instance = component.createInstance();
  instance.name = step.figmaName;
  await applyInstanceContentProps(instance, step, warnings);

  const childEntries: { child: CompositionNode; childPath: string; slot: string }[] = [];
  (node.children ?? []).forEach((child, i) =>
    childEntries.push({ child, childPath: `${path}.children[${i}]`, slot: 'default' })
  );
  for (const [slot, slotNodes] of Object.entries(node.slots ?? {})) {
    slotNodes.forEach((child, i) =>
      childEntries.push({ child, childPath: `${path}.slots.${slot}[${i}]`, slot })
    );
  }
  if (childEntries.length === 0) {
    // Leaf layout has no slot host or wrapper to land on; report it
    // instead of dropping the designer's spacing/background silently.
    for (const [prop, value] of Object.entries(step.layout)) {
      warnings.push(
        `${path} (${step.componentId}): layout.${prop}=${JSON.stringify(value)} is not applied to the Figma instance automatically; set it manually in Figma`
      );
    }
    return applyPlanVisibility(instance, step);
  }

  // Slot placement first: if the synced component carries a slot host
  // frame (named slot:<name>), children go inside the instance there.
  // Anything that cannot be placed falls back to the wrapper frame below.
  const assembled: { node: SceneNode; slot: string }[] = [];
  for (const { child, childPath, slot } of childEntries) {
    assembled.push({
      node: await assembleCompositionNode(child, stepByPath, nodeById, childPath, warnings),
      slot,
    });
  }
  const unplaced: SceneNode[] = [];
  const usedHosts = new Set<FrameNode>();
  for (const { node: childNode, slot } of assembled) {
    const names = figmaSlotFrameNames(slot);
    const host = instance.findOne(
      (n: SceneNode) => names.includes(n.name) && 'appendChild' in n
    ) as (SceneNode & ChildrenMixin) | null;
    let placed = false;
    if (host) {
      try {
        host.appendChild(childNode);
        placed = true;
        if (host.type === 'FRAME') usedHosts.add(host as FrameNode);
      } catch (e) {}
    }
    if (!placed) unplaced.push(childNode);
  }
  if (unplaced.length === 0) {
    if (Object.keys(step.layout).length > 0) {
      let applied = false;
      const layoutWarnings = new Set<string>();
      for (const host of usedHosts) {
        try {
          applyLayoutToFrame(host, step.layout, false, (message) =>
            layoutWarnings.add(`${path} (${step.componentId}): ${message}`)
          );
          applied = true;
        } catch (e) {}
      }
      warnings.push(...layoutWarnings);
      if (!applied) {
        for (const [prop, value] of Object.entries(step.layout)) {
          warnings.push(
            `${path} (${step.componentId}): layout.${prop}=${JSON.stringify(value)} could not be written to the slot host frame; set it manually in Figma`
          );
        }
      }
    }
    return applyPlanVisibility(instance, step);
  }
  warnings.push(
    `${path} (${step.componentId}): no slot host frame in synced component; ${unplaced.length} child node(s) placed in wrapper frame`
  );

  // Wrapper fallback: auto-layout frame holding the component instance
  // plus unplaced child assemblies. Gap/padding bind to the plan's
  // layout token variables when they exist in the file.
  const frame = figma.createFrame();
  frame.name = `${step.figmaName} / composition`;
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';
  frame.appendChild(instance);
  for (const childNode of unplaced) frame.appendChild(childNode);
  applyLayoutToFrame(frame, step.layout, true, (message) =>
    warnings.push(`${path} (${step.componentId}): ${message}`)
  );
  return applyPlanVisibility(frame, step);
}

function emptyCompositionReport(code: string, message: string, suggestion?: string): CompositionReport {
  return {
    ok: false,
    errors: [{ path: 'manifest', code, message, suggestion }],
    mappings: [],
    usedComponents: [],
    usedTokens: [],
    nodeCount: 0,
    manifestContentHash: null,
  };
}

/** UI pastes raw JSON text; API callers may send a parsed request object. */
function resolveCompositionRequest(payload: any): { request: unknown; parseReport: CompositionReport | null } {
  if (typeof payload?.requestText === 'string') {
    const { request, error } = parseCompositionPlanJson(payload.requestText);
    if (error) {
      return {
        request: null,
        parseReport: {
          ok: false,
          errors: [error],
          mappings: [],
          usedComponents: [],
          usedTokens: [],
          nodeCount: 0,
          manifestContentHash: null,
        },
      };
    }
    return { request, parseReport: null };
  }
  return { request: payload?.request, parseReport: null };
}

/**
 * Dry-run for the plugin UI: validate + assembly-plan only, creates
 * nothing. Every failure (no/tampered manifest, bad JSON, invalid plan,
 * missing synced components) returns the same structured report so the UI
 * can gate its assemble button on compositionCanAssemble.
 */
function validateCompositionPlanDryRun(payload: any) {
  let manifest: AtomManifestLike | null = null;
  try {
    manifest = requireValidManifest(payload);
  } catch (e: any) {
    const report = emptyCompositionReport('invalid-manifest', e.message);
    return {
      plan: null,
      report,
      assembly: null,
      canAssemble: false,
      reason: 'manifest를 먼저 바로잡아주세요',
      reportLines: formatCompositionReportLines(report, null),
    };
  }
  if (!manifest) {
    const report = emptyCompositionReport(
      'invalid-manifest',
      'atom.manifest.json이 없습니다. Local Studio에서 Pull을 먼저 실행하세요',
      'Sync & Inspect 탭에서 Pull 후 다시 검증하세요'
    );
    return {
      plan: null,
      report,
      assembly: null,
      canAssemble: false,
      reason: 'manifest가 없어 검증할 수 없어요',
      reportLines: formatCompositionReportLines(report, null),
    };
  }
  const { request, parseReport } = resolveCompositionRequest(payload);
  if (parseReport) {
    return {
      plan: null,
      report: parseReport,
      assembly: null,
      canAssemble: false,
      reason: 'JSON을 먼저 고쳐주세요',
      reportLines: formatCompositionReportLines(parseReport, null),
    };
  }
  const { plan, report } = validateCompositionRequest(request, manifest);
  const assembly = plan
    ? planCompositionAssembly(plan, manifest, collectExistingFigmaComponents().existing)
    : null;
  const gate = compositionCanAssemble(report, assembly);
  return {
    plan,
    report,
    assembly,
    canAssemble: gate.canAssemble,
    reason: gate.reason,
    reportLines: formatCompositionReportLines(report, assembly),
  };
}

async function assembleCompositionPlan(payload: any) {
  const manifest = requireValidManifest(payload);
  if (!manifest) {
    throw new Error('composition plan 조립에는 atom.manifest.json이 필요합니다');
  }
  const { request, parseReport } = resolveCompositionRequest(payload);
  if (parseReport) {
    return {
      assembled: false,
      plan: null,
      report: parseReport,
      assembly: null,
      warnings: [] as string[],
      reportLines: formatCompositionReportLines(parseReport, null),
    };
  }
  const { plan, report } = validateCompositionRequest(request, manifest);
  if (!plan) {
    return {
      assembled: false,
      plan: null,
      report,
      assembly: null,
      warnings: [] as string[],
      reportLines: formatCompositionReportLines(report, null),
    };
  }
  const { existing, nodeById } = collectExistingFigmaComponents();
  const assembly = planCompositionAssembly(plan, manifest, existing);
  if (!assembly.ready) {
    return {
      assembled: false,
      plan,
      report,
      assembly,
      warnings: [] as string[],
      reportLines: formatCompositionReportLines(report, assembly),
    };
  }

  const stepByPath: Record<string, AssemblyStep> = {};
  for (const step of assembly.steps) stepByPath[step.path] = step;
  const warnings: string[] = [];
  const assembledRoot = await assembleCompositionNode(
    plan.root,
    stepByPath,
    nodeById,
    'root',
    warnings
  );
  // Plan-level layout (background/gap/padding/align/justify) wraps the root
  // so validated fields are applied, not silently dropped.
  let root: SceneNode = assembledRoot;
  if (plan.layout && Object.keys(plan.layout).length > 0) {
    const frame = figma.createFrame();
    frame.primaryAxisSizingMode = 'AUTO';
    frame.counterAxisSizingMode = 'AUTO';
    frame.appendChild(assembledRoot);
    applyLayoutToFrame(frame, plan.layout, true, (message) =>
      warnings.push(`plan layout: ${message}`)
    );
    root = frame;
  }
  root.name = plan.name;
  let maxY = 0;
  for (const node of figma.currentPage.children) {
    if (node !== root) maxY = Math.max(maxY, node.y + node.height + 100);
  }
  root.x = 0;
  root.y = maxY;
  figma.currentPage.selection = [root];
  figma.viewport.scrollAndZoomIntoView([root]);
  return {
    assembled: true,
    plan,
    report,
    assembly,
    warnings,
    reportLines: [
      `🧩 "${plan.name}" 조립 완료 · 노드 ${report.nodeCount}개`,
      ...formatCompositionReportLines(report, assembly, warnings),
    ],
  };
}


// --- Drift detection adapter (read-only) -----------------------------------
// Collects the pluginData stamps written by the idempotent sync and hands
// them to the pure drift core. This path never mutates the document:
// reconciliation is an explicit user choice, never a silent overwrite.
function collectDriftSnapshot(): FigmaDriftSnapshot {
  const snapshot: FigmaDriftSnapshot = { components: [], variables: [] };
  const pages: PageNode[] = [];
  try {
    for (const child of figma.root.children) {
      if (child.type === 'PAGE') pages.push(child as PageNode);
    }
  } catch (e) {}
  if (pages.length === 0) pages.push(figma.currentPage);

  for (const page of pages) {
    let nodes: SceneNode[] = [];
    try {
      nodes = page.findAll(
        (node: SceneNode) =>
          node.type === 'COMPONENT_SET' ||
          (node.type === 'COMPONENT' && node.parent?.type !== 'COMPONENT_SET')
      );
    } catch (e) {
      continue;
    }
    for (const node of nodes) {
      const manifestId = getPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId);
      if (!manifestId) continue;
      snapshot.components.push({
        nodeId: node.id,
        name: node.name,
        isComponentSet: node.type === 'COMPONENT_SET',
        manifestId,
        fingerprint: getPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint) || null,
        contentHash: getPluginDataSafe(node, PLUGIN_DATA_KEYS.contentHash) || null,
        sceneHash: getPluginDataSafe(node, PLUGIN_DATA_KEYS.sceneHash) || null,
        variantNames:
          node.type === 'COMPONENT_SET'
            ? (node as ComponentSetNode).children
                .filter((child) => child.type === 'COMPONENT')
                .map((child) => child.name)
            : undefined,
        // Absent/malformed stamp (legacy sync) decodes to undefined and
        // drift degrades to duplicate/empty-set checks only.
        expectedVariantNames: decodeVariantNamesStamp(
          getPluginDataSafe(node, PLUGIN_DATA_KEYS.variantNames)
        ),
        slotHostNames: (() => {
          try {
            const hosts = new Set<string>();
            const variants =
              node.type === 'COMPONENT_SET'
                ? (node as ComponentSetNode).children.filter((c) => c.type === 'COMPONENT')
                : [node];
            for (const variant of variants as SceneNode[]) {
              if ('findAll' in variant) {
                for (const d of (variant as FrameNode).findAll(() => true)) {
                  if (/^(slot[:/]|AtomSlot \/ )/.test(d.name)) hosts.add(d.name);
                }
              }
            }
            return [...hosts];
          } catch (e) {
            return undefined;
          }
        })(),
      });
    }
  }

  try {
    for (const variable of figma.variables.getLocalVariables()) {
      const tokenId = getPluginDataSafe(variable, PLUGIN_DATA_KEYS.tokenId);
      if (!tokenId) continue;
      snapshot.variables.push({
        variableId: variable.id,
        name: variable.name,
        tokenId,
        contentHash: getPluginDataSafe(variable, PLUGIN_DATA_KEYS.contentHash) || null,
      });
    }
  } catch (e) {}
  return snapshot;
}

function checkDrift(payload: any) {
  const manifest = requireValidManifest(payload);
  if (!manifest) {
    return {
      report: null,
      reportLines: [
        '❌ atom.manifest.json이 없습니다.',
        'Sync 탭에서 Local Studio Pull을 먼저 실행한 뒤 다시 검사하세요.',
      ],
    };
  }
  const snapshot = collectDriftSnapshot();
  if (Array.isArray(payload?.instructions)) snapshot.instructions = payload.instructions;
  const report = buildDriftReport(manifest, snapshot);
  return { report, reportLines: formatDriftReportLines(report) };
}

// ============================================================================
// 6. MESSAGE DISPATCHER
// ============================================================================
figma.ui.onmessage = async (msg: any) => {
  try {
    if (msg.type === 'SYNC_ALL_TOKENS') {
      const result = await syncAllTokens(msg.payload);
      figma.ui.postMessage({ type: 'SYNC_TOKENS_SUCCESS', payload: result });
      figma.notify(`✅ ${result.count}개 토큰 Variables (${result.modesCount}개 테마 모드) 동기화 완료!`);
    } else if (msg.type === 'UPDATE_TOKEN_VALUE') {
      const result = await updateTokenValue(msg.payload);
      figma.ui.postMessage({ type: 'UPDATE_TOKEN_SUCCESS', payload: result });
    } else if (msg.type === 'UPDATE_SEMANTIC_TOKEN') {
      const result = await updateSemanticToken(msg.payload);
      figma.ui.postMessage({ type: 'UPDATE_TOKEN_SUCCESS', payload: result });
    } else if (msg.type === 'UPDATE_COMPONENT_BINDING') {
      const result = await updateComponentBinding(msg.payload);
      figma.ui.postMessage({ type: 'UPDATE_COMPONENT_BINDING_SUCCESS', payload: result });
      if (result.updatedCount > 0) {
        figma.notify(`🔗 ${result.componentId}.${result.propKey} ➔ ${result.tokenId} (${result.updatedCount}개 변형 반영)`);
      }
    } else if (msg.type === 'APPLY_TOKEN_TO_SELECTION') {
      const result = await applyTokenToSelection(msg.payload);
      figma.ui.postMessage({ type: 'APPLY_TOKEN_SUCCESS', payload: result });
      figma.notify(`🎯 [${result.tokenId}] 토큰이 선택한 레이어에 바인딩되었습니다.`);
    } else if (msg.type === 'RENDER_CAPTURED_COMPONENTS') {
      const result = await renderCapturedComponents(msg.payload);
      figma.ui.postMessage({ type: 'GENERATE_COMPONENTS_SUCCESS', payload: result });
      figma.notify(`🚀 Studio 실제 DOM 기반 ${result.setsCount}개 컴포넌트 (${result.variantCount}개 변형) 생성 완료!`);
    } else if (msg.type === 'VALIDATE_COMPOSITION_PLAN') {
      const result = validateCompositionPlanDryRun(msg.payload);
      figma.ui.postMessage({ type: 'VALIDATE_COMPOSITION_PLAN_RESULT', payload: result });
    } else if (msg.type === 'ASSEMBLE_COMPOSITION_PLAN') {
      const result = await assembleCompositionPlan(msg.payload);
      figma.ui.postMessage({ type: 'ASSEMBLE_COMPOSITION_PLAN_RESULT', payload: result });
      if (result.assembled) {
        figma.notify(`🧩 composition plan "${result.plan?.name}" 조립 완료 (${result.report.nodeCount}개 노드)`);
      } else if (result.report.errors.length > 0) {
        figma.notify(`❌ composition plan 검증 실패: ${result.report.errors[0].message}`, { error: true });
      } else {
        figma.notify(`⚠️ 먼저 동기화해야 할 컴포넌트: ${result.assembly?.missingComponentIds.join(', ')}`, { error: true });
      }
    } else if (msg.type === 'CHECK_DRIFT') {
      const result = checkDrift(msg.payload);
      figma.ui.postMessage({ type: 'DRIFT_REPORT_RESULT', payload: result });
      if (result.report) {
        figma.notify(
          result.report.clean
            ? '✅ drift 없음: 모든 등록 항목이 manifest와 일치합니다.'
            : '🧭 drift 검사 완료: 보고를 확인하세요 (아무것도 바꾸지 않았어요)'
        );
      }
    } else if (msg.type === 'EXPORT_FIGMA_VARIABLES') {
      const result = await exportFigmaVariables();
      figma.ui.postMessage({
        type: 'EXPORT_FIGMA_VARIABLES_RESULT',
        payload: { ...result, pushToStudio: !!msg.payload?.pushToStudio, downloadJson: !!msg.payload?.downloadJson },
      });
      figma.notify(`📤 Figma Variables 추출 완료 (${result.paletteCount}개 팔레트 · ${result.semanticCount}개 시맨틱)`);
    } else if (msg.type === 'INSPECT_SELECTION') {
      const selection = figma.currentPage.selection;
      if (selection.length === 0) {
        figma.notify('⚠️ 검사할 레이어를 먼저 선택해주세요.');
        return;
      }
      const data = selection.map((node: any) => inspectNode(node));
      figma.ui.postMessage({ type: 'INSPECT_SELECTION_RESULT', payload: data });
      figma.notify(`🔍 ${selection.length}개 노드 정보가 클립보드로 추출되었습니다.`);
    }
  } catch (err: any) {
    figma.ui.postMessage({ type: 'ERROR', error: err.message });
    figma.notify(`❌ 오류: ${err.message}`, { error: true });
  }
};
