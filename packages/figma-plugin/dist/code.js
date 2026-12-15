"use strict";
(() => {
  // src/manifestSync.ts
  var SUPPORTED_MANIFEST_SCHEMA_VERSION = 1;
  var PLUGIN_DATA_KEYS = {
    manifestId: "atomManifestId",
    fingerprint: "atomManifestFingerprint",
    contentHash: "atomManifestContentHash",
    schemaVersion: "atomManifestSchemaVersion",
    sceneHash: "atomManifestSceneHash",
    tokenId: "atomManifestTokenId"
  };
  function canonicalStringify(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
    if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(",")}]`;
    const entries = Object.entries(value).filter(([, v]) => v !== void 0).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(",")}}`;
  }
  var SHA256_K = [
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ];
  function utf8Bytes(input) {
    const bytes = [];
    for (let i = 0; i < input.length; i++) {
      let code = input.charCodeAt(i);
      if (code < 128) {
        bytes.push(code);
      } else if (code < 2048) {
        bytes.push(192 | code >> 6, 128 | code & 63);
      } else if (code >= 55296 && code <= 56319 && i + 1 < input.length) {
        const next = input.charCodeAt(i + 1);
        if (next >= 56320 && next <= 57343) {
          code = 65536 + (code - 55296 << 10) + (next - 56320);
          i++;
          bytes.push(
            240 | code >> 18,
            128 | code >> 12 & 63,
            128 | code >> 6 & 63,
            128 | code & 63
          );
        } else {
          bytes.push(239, 191, 189);
        }
      } else {
        bytes.push(224 | code >> 12, 128 | code >> 6 & 63, 128 | code & 63);
      }
    }
    return bytes;
  }
  function sha256Hex(input) {
    const bytes = utf8Bytes(input);
    const bitLength = bytes.length * 8;
    bytes.push(128);
    while (bytes.length % 64 !== 56) bytes.push(0);
    bytes.push(0, 0, 0, 0);
    bytes.push(bitLength >>> 24 & 255, bitLength >>> 16 & 255, bitLength >>> 8 & 255, bitLength & 255);
    let h0 = 1779033703, h1 = 3144134277, h2 = 1013904242, h3 = 2773480762;
    let h4 = 1359893119, h5 = 2600822924, h6 = 528734635, h7 = 1541459225;
    const w = new Array(64).fill(0);
    const rotr = (x, n) => (x >>> n | x << 32 - n) >>> 0;
    for (let block = 0; block < bytes.length; block += 64) {
      for (let i = 0; i < 16; i++) {
        const j = block + i * 4;
        w[i] = (bytes[j] << 24 | bytes[j + 1] << 16 | bytes[j + 2] << 8 | bytes[j + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10) >>> 0;
        w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = (e & f ^ ~e & g) >>> 0;
        const temp1 = h + s1 + ch + SHA256_K[i] + w[i] >>> 0;
        const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = (a & b ^ a & c ^ b & c) >>> 0;
        const temp2 = s0 + maj >>> 0;
        h = g;
        g = f;
        f = e;
        e = d + temp1 >>> 0;
        d = c;
        c = b;
        b = a;
        a = temp1 + temp2 >>> 0;
      }
      h0 = h0 + a >>> 0;
      h1 = h1 + b >>> 0;
      h2 = h2 + c >>> 0;
      h3 = h3 + d >>> 0;
      h4 = h4 + e >>> 0;
      h5 = h5 + f >>> 0;
      h6 = h6 + g >>> 0;
      h7 = h7 + h >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, "0")).join("");
  }
  function computeManifestContentHash(manifest) {
    const { contentHash: _ignored, ...withoutHash } = manifest;
    return sha256Hex(canonicalStringify(withoutHash));
  }
  function validateAtomManifest(input) {
    const errors = [];
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return { ok: false, manifest: null, errors: ["manifest is not an object"] };
    }
    const manifest = input;
    if (manifest.schemaVersion !== SUPPORTED_MANIFEST_SCHEMA_VERSION) {
      errors.push(
        `unsupported manifest schemaVersion: ${String(manifest.schemaVersion)} (expected ${SUPPORTED_MANIFEST_SCHEMA_VERSION})`
      );
    }
    if (!Array.isArray(manifest.components)) {
      errors.push("manifest.components is not an array");
    } else {
      const seen = /* @__PURE__ */ new Set();
      for (const component of manifest.components) {
        if (!component || typeof component.id !== "string" || !component.id) {
          errors.push("manifest component without a string id");
          continue;
        }
        if (seen.has(component.id)) errors.push(`duplicate manifest component id: ${component.id}`);
        seen.add(component.id);
      }
    }
    if (typeof manifest.contentHash !== "string" || !manifest.contentHash) {
      errors.push("manifest.contentHash is missing");
    } else if (errors.length === 0) {
      const recomputed = computeManifestContentHash(manifest);
      if (recomputed !== manifest.contentHash) {
        errors.push("manifest contentHash mismatch: manifest was edited or is stale; regenerate it with `atomsystem manifest`");
      }
    }
    return { ok: errors.length === 0, manifest: errors.length === 0 ? manifest : null, errors };
  }
  function pascalCaseId(id) {
    return id.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
  }
  function figmaComponentSetName(component) {
    const base = component.figma?.componentSetName || pascalCaseId(component.id);
    return `AtomSystem / ${base}`;
  }
  function legacyFigmaNames(component) {
    const base = component.figma?.componentSetName || pascalCaseId(component.id);
    return [
      figmaComponentSetName(component),
      base,
      `AtomSystem / ${pascalCaseId(component.id)}`
    ].filter((name, index, all) => all.indexOf(name) === index);
  }
  function isLegacySingleComponentName(component, nodeName) {
    return nodeName.startsWith(`AtomSystem / ${component.id} (`);
  }
  function componentFingerprint(component) {
    return sha256Hex(
      canonicalStringify({
        id: component.id,
        figmaComponentSetName: component.figma?.componentSetName ?? null,
        variantProperties: component.figma?.variantProperties ?? null,
        variants: component.variants ?? [],
        types: component.types ?? [],
        statuses: component.statuses ?? [],
        tokenBindings: component.tokenBindings ?? {},
        tokenRefs: component.tokenRefs ?? [],
        tokenValueHash: component.tokenValueHash ?? null,
        sourceHash: component.sourceHash ?? null
      })
    );
  }
  function planManifestSync(manifest, existing, requestedIds) {
    const requested = requestedIds ? new Set(requestedIds) : null;
    const claimedNodeIds = /* @__PURE__ */ new Set();
    const entries = [];
    for (const component of manifest.components) {
      if (requested && !requested.has(component.id)) continue;
      const fingerprint = componentFingerprint(component);
      const targetName = figmaComponentSetName(component);
      let match = existing.find(
        (node) => node.manifestId === component.id && !claimedNodeIds.has(node.nodeId)
      );
      let adopt = false;
      if (!match) {
        const names = legacyFigmaNames(component);
        match = existing.find(
          (node) => !node.manifestId && !claimedNodeIds.has(node.nodeId) && (names.includes(node.name) || isLegacySingleComponentName(component, node.name))
        );
        adopt = Boolean(match);
      }
      if (!match) {
        entries.push({
          action: "create",
          componentId: component.id,
          figmaName: targetName,
          fingerprint,
          existingNodeId: null,
          adopt: false,
          reason: "no existing Figma component for this manifest id"
        });
        continue;
      }
      claimedNodeIds.add(match.nodeId);
      const needsRename = match.isComponentSet && match.name !== targetName;
      if (!adopt && !needsRename && match.fingerprint === fingerprint) {
        entries.push({
          action: "unchanged",
          componentId: component.id,
          figmaName: targetName,
          fingerprint,
          existingNodeId: match.nodeId,
          adopt: false,
          reason: "fingerprint matches the last sync"
        });
      } else {
        entries.push({
          action: "update",
          componentId: component.id,
          figmaName: targetName,
          fingerprint,
          existingNodeId: match.nodeId,
          adopt,
          reason: adopt ? "adopting legacy node matched by name; stamping manifest id" : needsRename ? "renaming to the manifest Figma name in place" : "manifest fingerprint changed since the last sync"
        });
      }
    }
    const manifestIds = new Set(manifest.components.map((c) => c.id));
    for (const node of existing) {
      if (node.manifestId && !manifestIds.has(node.manifestId) && !claimedNodeIds.has(node.nodeId)) {
        entries.push({
          action: "removed-report",
          componentId: node.manifestId,
          figmaName: node.name,
          fingerprint: node.fingerprint ?? "",
          existingNodeId: node.nodeId,
          adopt: false,
          reason: "component no longer in the manifest; kept in Figma, not deleted"
        });
      }
    }
    const counts = {
      create: 0,
      update: 0,
      unchanged: 0,
      "removed-report": 0
    };
    for (const entry of entries) counts[entry.action]++;
    return { entries, counts };
  }
  function planRemovedVariables(manifest, stampedTokenIds) {
    const known = new Set(manifest.tokens?.ids ?? []);
    return [...new Set(stampedTokenIds.filter((id) => id && !known.has(id)))].sort();
  }
  function variantNameMatches(existingName, sceneName, figmaName) {
    if (!sceneName) return false;
    return existingName === sceneName || existingName === `${figmaName} (${sceneName})`;
  }

  // src/code.ts
  figma.showUI(__html__, { width: 500, height: 740, themeColors: true });
  function parseCssColor(colorStr) {
    if (!colorStr || colorStr === "transparent" || colorStr === "rgba(0, 0, 0, 0)") return null;
    const s = colorStr.trim();
    if (s.startsWith("#")) {
      let c = s.replace("#", "");
      if (c.length === 3) c = c.split("").map((x) => x + x).join("");
      const num = parseInt(c, 16);
      if (isNaN(num)) return null;
      if (c.length === 8) {
        return {
          r: (num >> 24 & 255) / 255,
          g: (num >> 16 & 255) / 255,
          b: (num >> 8 & 255) / 255,
          a: (num & 255) / 255
        };
      }
      return {
        r: (num >> 16 & 255) / 255,
        g: (num >> 8 & 255) / 255,
        b: (num & 255) / 255,
        a: 1
      };
    }
    const rgbMatch = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
    if (rgbMatch) {
      return {
        r: Math.min(255, parseFloat(rgbMatch[1])) / 255,
        g: Math.min(255, parseFloat(rgbMatch[2])) / 255,
        b: Math.min(255, parseFloat(rgbMatch[3])) / 255,
        a: rgbMatch[4] !== void 0 ? parseFloat(rgbMatch[4]) : 1
      };
    }
    return null;
  }
  function parsePixel(val) {
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const matched = val.match(/^([\d.]+)px$/);
      if (matched) return parseFloat(matched[1]);
      const num = parseFloat(val);
      if (!isNaN(num)) return num;
    }
    return null;
  }
  var variablesMap = {};
  var resolvedValuesMap = {};
  function registerVarAlias(keys, variable, rawVal) {
    for (const k of keys) {
      if (!k) continue;
      variablesMap[k] = variable;
      if (rawVal !== void 0) resolvedValuesMap[k] = rawVal;
    }
    variablesMap[variable.name] = variable;
    if (rawVal !== void 0) resolvedValuesMap[variable.name] = rawVal;
  }
  function tokenIdToFigmaVarName(tokenId, category) {
    if (tokenId === "--atom-palette-white") return "color/neutral/white";
    if (tokenId.startsWith("--atom-palette-")) {
      return `color/${tokenId.replace(/^--atom-palette-/, "").replace(/-/g, "/")}`;
    }
    if (tokenId.startsWith("--atom-space-") || category === "spacing" || category === "size") {
      return `spacing/${tokenId.replace(/^--atom-space-/, "").replace(/^--atom-/, "")}`;
    }
    if (tokenId.startsWith("--atom-radius-") || category === "radius") {
      return `radius/${tokenId.replace(/^--atom-radius-/, "")}`;
    }
    if (tokenId.startsWith("--atom-typography-") || tokenId.startsWith("--atom-font-weight-") || category === "typography") {
      const key = tokenId.replace(/^--atom-typography-/, "").replace(/^--atom-font-weight-/, "");
      return tokenId.includes("weight") ? `typography/weight/${key}` : `typography/size/${key}`;
    }
    if (tokenId.startsWith("--atom-color-")) {
      const raw = tokenId.replace(/^--atom-color-/, "");
      let state = "default";
      let key = raw;
      if (raw.endsWith("-hover")) {
        state = "hover";
        key = raw.slice(0, -6);
      } else if (raw.endsWith("-subtle")) {
        state = "subtle";
        key = raw.slice(0, -7);
      }
      if (key === "destructive") key = "danger";
      return `color/${key}/${state}`;
    }
    return tokenId.replace(/^--atom-/, "").replace(/-/g, "/");
  }
  function findVariableByTokenId(tokenId, category) {
    if (!tokenId) return null;
    if (variablesMap[tokenId]) return variablesMap[tokenId];
    const expectedName = tokenIdToFigmaVarName(tokenId, category);
    const localVars = figma.variables.getLocalVariables();
    const found = localVars.find((v) => v.name === expectedName || v.name === tokenId);
    if (found) {
      variablesMap[tokenId] = found;
      variablesMap[found.name] = found;
      return found;
    }
    return null;
  }
  function requireValidManifest(payload) {
    if (!payload?.manifest) return null;
    const result = validateAtomManifest(payload.manifest);
    if (!result.ok || !result.manifest) {
      throw new Error(`atom.manifest.json \uAC80\uC99D \uC2E4\uD328: ${result.errors.join("; ")}`);
    }
    return result.manifest;
  }
  function getPluginDataSafe(node, key) {
    try {
      return node?.getPluginData?.(key) || "";
    } catch (e) {
      return "";
    }
  }
  function setPluginDataSafe(node, key, value) {
    try {
      node?.setPluginData?.(key, value);
    } catch (e) {
    }
  }
  function stampManifestData(node, componentId, fingerprint, manifest, sceneHash) {
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId, componentId);
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint, fingerprint);
    if (manifest) {
      setPluginDataSafe(node, PLUGIN_DATA_KEYS.contentHash, manifest.contentHash);
      setPluginDataSafe(node, PLUGIN_DATA_KEYS.schemaVersion, String(manifest.schemaVersion));
    }
    if (sceneHash) setPluginDataSafe(node, PLUGIN_DATA_KEYS.sceneHash, sceneHash);
  }
  async function syncAllTokens(payload) {
    const manifest = requireValidManifest(payload);
    const tokensData = payload?.tokens || payload;
    const studioRegistry = payload?.registry;
    const collections = figma.variables.getLocalVariableCollections();
    let primCollection = collections.find((c) => c.name === "1. AtomSystem Primitives");
    if (!primCollection) {
      primCollection = figma.variables.createVariableCollection("1. AtomSystem Primitives");
      primCollection.renameMode(primCollection.modes[0].modeId, "Value");
    }
    const primModeId = primCollection.modes[0].modeId;
    let semCollection = collections.find((c) => c.name === "2. AtomSystem Semantic");
    if (!semCollection) {
      semCollection = figma.variables.createVariableCollection("2. AtomSystem Semantic");
    }
    const themes = Array.isArray(studioRegistry?.themes) && studioRegistry.themes.length > 0 ? studioRegistry.themes : [{ id: "ocean-blue", name: "Ocean Blue (Light)", mode: "light" }];
    const themeModeIds = {};
    semCollection.renameMode(semCollection.modes[0].modeId, themes[0].name || "Default");
    themeModeIds[themes[0].id] = semCollection.modes[0].modeId;
    for (let i = 1; i < Math.min(themes.length, 4); i++) {
      const th = themes[i];
      const existingMode = semCollection.modes.find((m) => m.name === th.name);
      if (existingMode) {
        themeModeIds[th.id] = existingMode.modeId;
      } else {
        try {
          const newModeId = semCollection.addMode(th.name);
          themeModeIds[th.id] = newModeId;
        } catch (e) {
          break;
        }
      }
    }
    const localVars = figma.variables.getLocalVariables();
    let createdCount = 0;
    const upsertVar = (col, name, type, scopes, desc) => {
      let v = localVars.find((item) => item.name === name && item.variableCollectionId === col.id);
      if (!v) {
        v = figma.variables.createVariable(name, col, type);
        localVars.push(v);
      }
      if (desc) v.description = desc;
      try {
        v.scopes = scopes;
      } catch (e) {
      }
      createdCount++;
      return v;
    };
    if (Array.isArray(studioRegistry?.paletteVariables)) {
      for (const pv of studioRegistry.paletteVariables) {
        if (pv.category === "color" && typeof pv.value === "string" && pv.value.startsWith("#")) {
          const cleanName = pv.id.replace(/^--atom-palette-/, "").replace(/-/g, "/");
          const varName = `color/${cleanName}`;
          const v = upsertVar(primCollection, varName, "COLOR", ["ALL_FILLS", "STROKE_COLOR"], pv.description || pv.name);
          const rgba = parseCssColor(pv.value) || { r: 0.19, g: 0.51, b: 0.96, a: 1 };
          v.setValueForMode(primModeId, { r: rgba.r, g: rgba.g, b: rgba.b });
          registerVarAlias([pv.id, varName], v, pv.value);
        } else if (pv.category === "spacing" || pv.category === "size") {
          const px = parsePixel(pv.value);
          if (px !== null) {
            const key = pv.id.replace(/^--atom-space-/, "").replace(/^--atom-/, "");
            const varName = `spacing/${key}`;
            const v = upsertVar(primCollection, varName, "FLOAT", ["GAP", "WIDTH_HEIGHT"], pv.description || pv.name);
            v.setValueForMode(primModeId, px);
            registerVarAlias([pv.id, varName], v, px);
          }
        } else if (pv.category === "radius") {
          const px = parsePixel(pv.value);
          if (px !== null) {
            const key = pv.id.replace(/^--atom-radius-/, "");
            const varName = `radius/${key}`;
            const v = upsertVar(primCollection, varName, "FLOAT", ["CORNER_RADIUS"], pv.description || pv.name);
            v.setValueForMode(primModeId, px);
            registerVarAlias([pv.id, varName], v, px);
          }
        } else if (pv.category === "typography") {
          const px = parsePixel(pv.value);
          if (px !== null) {
            const key = pv.id.replace(/^--atom-typography-/, "").replace(/^--atom-font-weight-/, "");
            const varName = pv.id.includes("weight") ? `typography/weight/${key}` : `typography/size/${key}`;
            const v = upsertVar(primCollection, varName, "FLOAT", ["FONT_SIZE", "FONT_WEIGHT"], pv.description || pv.name);
            v.setValueForMode(primModeId, px);
            registerVarAlias([pv.id, varName], v, px);
          }
        }
      }
    }
    if (!variablesMap["--atom-palette-white"]) {
      const wv = upsertVar(primCollection, "color/neutral/white", "COLOR", ["ALL_FILLS", "STROKE_COLOR"], "Pure White");
      wv.setValueForMode(primModeId, { r: 1, g: 1, b: 1 });
      registerVarAlias(["--atom-palette-white", "color/neutral/white"], wv, "#ffffff");
    }
    if (Array.isArray(studioRegistry?.statusTokens)) {
      for (const st of studioRegistry.statusTokens) {
        const bindSemanticState = (suffix, varId, defaultPalId, desc) => {
          const semName = `color/${st.key}/${suffix}`;
          const semVar = upsertVar(semCollection, semName, "COLOR", ["ALL_FILLS", "STROKE_COLOR"], desc);
          for (const th of themes) {
            const modeId = themeModeIds[th.id];
            if (!modeId) continue;
            let palIdForTheme = defaultPalId;
            if (suffix === "default" && th.semanticOverrides?.[st.key]) {
              palIdForTheme = th.semanticOverrides[st.key];
            }
            const targetPrim = variablesMap[palIdForTheme];
            if (targetPrim) {
              semVar.setValueForMode(modeId, figma.variables.createVariableAlias(targetPrim));
            } else {
              const hex = resolvedValuesMap[palIdForTheme] || "#3182f6";
              const rgba = parseCssColor(hex) || { r: 0.19, g: 0.51, b: 0.96, a: 1 };
              semVar.setValueForMode(modeId, { r: rgba.r, g: rgba.g, b: rgba.b });
            }
          }
          registerVarAlias([varId, semName], semVar, resolvedValuesMap[defaultPalId] || "#3182f6");
        };
        bindSemanticState("default", st.id, st.paletteId, st.description);
        bindSemanticState("hover", `${st.id}-hover`, st.hoverPaletteId, `${st.name} Hover`);
        bindSemanticState("subtle", `${st.id}-subtle`, st.subtlePaletteId, `${st.name} Subtle`);
        if (st.key === "danger") {
          bindSemanticState("default", "--atom-color-destructive", st.paletteId, st.description);
          bindSemanticState("hover", "--atom-color-destructive-hover", st.hoverPaletteId, `${st.name} Hover`);
          bindSemanticState("subtle", "--atom-color-destructive-subtle", st.subtlePaletteId, `${st.name} Subtle`);
        }
      }
    }
    let removedVariables = [];
    if (manifest) {
      const stampedBefore = figma.variables.getLocalVariables().map((v) => getPluginDataSafe(v, PLUGIN_DATA_KEYS.tokenId)).filter(Boolean);
      removedVariables = planRemovedVariables(manifest, stampedBefore);
      for (const [tokenId, variable] of Object.entries(variablesMap)) {
        if (!tokenId.startsWith("--")) continue;
        setPluginDataSafe(variable, PLUGIN_DATA_KEYS.tokenId, tokenId);
        setPluginDataSafe(variable, PLUGIN_DATA_KEYS.contentHash, manifest.contentHash);
        setPluginDataSafe(variable, PLUGIN_DATA_KEYS.schemaVersion, String(manifest.schemaVersion));
      }
    }
    return {
      count: createdCount,
      modesCount: Object.keys(themeModeIds).length,
      manifestContentHash: manifest?.contentHash ?? null,
      removedVariables
    };
  }
  function makeBoundPaintFromCss(cssColorStr, tokenId) {
    const rgba = parseCssColor(cssColorStr);
    if (!rgba) return null;
    let paint = {
      type: "SOLID",
      color: { r: rgba.r, g: rgba.g, b: rgba.b },
      opacity: rgba.a
    };
    const v = findVariableByTokenId(tokenId, "color");
    if (v && v.resolvedType === "COLOR") {
      try {
        paint = figma.variables.setBoundVariableForPaint(paint, "color", v);
      } catch (e) {
      }
    }
    return paint;
  }
  function bindFloatProp(node, field, numVal, tokenId) {
    node[field] = numVal;
    const v = findVariableByTokenId(tokenId);
    if (v && v.resolvedType === "FLOAT") {
      try {
        node.setBoundVariable(field, v);
      } catch (e) {
      }
    }
  }
  async function applyTokenToSelection(payload) {
    const selection = figma.currentPage.selection;
    if (selection.length === 0) {
      throw new Error("\uBA3C\uC800 \uD53C\uADF8\uB9C8 \uCE94\uBC84\uC2A4\uC5D0\uC11C \uC801\uC6A9\uD560 \uD504\uB808\uC784\uC774\uB098 \uB3C4\uD615\uC744 \uC120\uD0DD\uD574\uC8FC\uC138\uC694.");
    }
    const { tokenId, value, targetProp } = payload;
    let appliedCount = 0;
    for (const node of selection) {
      if (targetProp === "fill" && "fills" in node) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          node.fills = [paint];
          appliedCount++;
        }
      } else if (targetProp === "stroke" && "strokes" in node) {
        const paint = makeBoundPaintFromCss(value, tokenId);
        if (paint) {
          node.strokes = [paint];
          if (!node.strokeWeight) node.strokeWeight = 1;
          appliedCount++;
        }
      } else if (targetProp === "radius" && "cornerRadius" in node) {
        const px = parsePixel(value) ?? 8;
        bindFloatProp(node, "cornerRadius", px, tokenId);
        bindFloatProp(node, "topLeftRadius", px, tokenId);
        bindFloatProp(node, "topRightRadius", px, tokenId);
        bindFloatProp(node, "bottomLeftRadius", px, tokenId);
        bindFloatProp(node, "bottomRightRadius", px, tokenId);
        appliedCount++;
      } else if (targetProp === "padding" && "paddingLeft" in node) {
        const px = parsePixel(value) ?? 12;
        bindFloatProp(node, "paddingLeft", px, tokenId);
        bindFloatProp(node, "paddingRight", px, tokenId);
        bindFloatProp(node, "paddingTop", px, tokenId);
        bindFloatProp(node, "paddingBottom", px, tokenId);
        appliedCount++;
      } else if (targetProp === "gap" && "itemSpacing" in node) {
        const px = parsePixel(value) ?? 8;
        bindFloatProp(node, "itemSpacing", px, tokenId);
        appliedCount++;
      }
    }
    return { appliedCount, tokenId };
  }
  function buildFigmaNodeFromDomScene(scene, isRootComponent) {
    if (scene.kind === "SVG" && scene.svgMarkup) {
      try {
        const svgFrame = figma.createNodeFromSvg(scene.svgMarkup);
        svgFrame.name = scene.name || "Icon";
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
    if (scene.kind === "TEXT") {
      const textNode = figma.createText();
      textNode.name = scene.name || "Text";
      const fontStyle = scene.fontWeight && scene.fontWeight >= 600 ? "Medium" : "Regular";
      textNode.fontName = { family: "Inter", style: fontStyle };
      textNode.fontSize = Math.max(9, Math.round(scene.fontSize || 13));
      textNode.characters = scene.characters || "";
      const paint = makeBoundPaintFromCss(scene.color || "#0f172a", scene.tokenText);
      if (paint) textNode.fills = [paint];
      return textNode;
    }
    const frame = isRootComponent ? figma.createComponent() : figma.createFrame();
    frame.name = scene.name || "Frame";
    frame.layoutMode = scene.layoutMode === "VERTICAL" ? "VERTICAL" : "HORIZONTAL";
    frame.primaryAxisSizingMode = "AUTO";
    frame.counterAxisSizingMode = "AUTO";
    if (scene.justifyContent === "space-between") {
      frame.primaryAxisAlignItems = "SPACE_BETWEEN";
    } else if (scene.justifyContent === "flex-end") {
      frame.primaryAxisAlignItems = "MAX";
    } else if (scene.justifyContent === "center") {
      frame.primaryAxisAlignItems = "CENTER";
    } else {
      frame.primaryAxisAlignItems = "MIN";
    }
    if (scene.alignItems === "center") {
      frame.counterAxisAlignItems = "CENTER";
    } else if (scene.alignItems === "flex-end") {
      frame.counterAxisAlignItems = "MAX";
    } else {
      frame.counterAxisAlignItems = "MIN";
    }
    const tok = scene.tokens || {};
    bindFloatProp(frame, "itemSpacing", Math.round(scene.gap || 0), tok.gap);
    bindFloatProp(frame, "paddingLeft", Math.round(scene.paddingLeft || 0), tok.px);
    bindFloatProp(frame, "paddingRight", Math.round(scene.paddingRight || 0), tok.px);
    bindFloatProp(frame, "paddingTop", Math.round(scene.paddingTop || 0), tok.py);
    bindFloatProp(frame, "paddingBottom", Math.round(scene.paddingBottom || 0), tok.py);
    const radPx = Math.round(scene.borderRadius || 0);
    bindFloatProp(frame, "cornerRadius", radPx, tok.radius);
    bindFloatProp(frame, "topLeftRadius", radPx, tok.radius);
    bindFloatProp(frame, "topRightRadius", radPx, tok.radius);
    bindFloatProp(frame, "bottomLeftRadius", radPx, tok.radius);
    bindFloatProp(frame, "bottomRightRadius", radPx, tok.radius);
    const bgPaint = makeBoundPaintFromCss(scene.backgroundColor, tok.bg);
    frame.fills = bgPaint ? [bgPaint] : [];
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
    if (typeof scene.opacity === "number") {
      frame.opacity = scene.opacity;
    }
    if (scene.hasShadow) {
      frame.effects = [{
        type: "DROP_SHADOW",
        color: { r: 0, g: 0, b: 0, a: 0.12 },
        offset: { x: 0, y: 4 },
        radius: 12,
        spread: 0,
        visible: true,
        blendMode: "NORMAL"
      }];
    }
    const children = Array.isArray(scene.children) ? scene.children : [];
    for (const childScene of children) {
      const childNode = buildFigmaNodeFromDomScene(childScene, false);
      frame.appendChild(childNode);
    }
    if (children.length === 0 && scene.width && scene.height) {
      frame.layoutMode = "NONE";
      frame.resize(scene.width, scene.height);
    } else if (scene.justifyContent === "space-between" && scene.width) {
      if (frame.layoutMode === "HORIZONTAL") {
        frame.primaryAxisSizingMode = "FIXED";
        frame.resize(scene.width, Math.max(frame.height, scene.height || 36));
      } else {
        frame.counterAxisSizingMode = "FIXED";
        frame.resize(scene.width, frame.height);
      }
    }
    return frame;
  }
  function collectExistingFigmaComponents() {
    const existing = [];
    const nodeById = {};
    const pages = [];
    try {
      for (const child of figma.root.children) {
        if (child.type === "PAGE") pages.push(child);
      }
    } catch (e) {
    }
    if (pages.length === 0) pages.push(figma.currentPage);
    for (const page of pages) {
      let nodes = [];
      try {
        nodes = page.findAll(
          (node) => node.type === "COMPONENT_SET" || node.type === "COMPONENT" && node.parent?.type !== "COMPONENT_SET"
        );
      } catch (e) {
        continue;
      }
      for (const node of nodes) {
        const manifestId = getPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId);
        if (!manifestId && !node.name.startsWith("AtomSystem / ")) continue;
        existing.push({
          nodeId: node.id,
          name: node.name,
          manifestId: manifestId || null,
          fingerprint: getPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint) || null,
          isComponentSet: node.type === "COMPONENT_SET"
        });
        nodeById[node.id] = node;
      }
    }
    return { existing, nodeById };
  }
  function buildVariantComponents(setSpec) {
    const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
    const compNodes = [];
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
      const compNode = buildFigmaNodeFromDomScene(vScene, true);
      compNode.x = colX;
      compNode.y = rowY;
      compNodes.push(compNode);
      colX += compNode.width + 24;
      if (compNode.height > maxRowH) maxRowH = compNode.height;
    }
    return compNodes;
  }
  function copyComponentInternals(target, source) {
    while (target.children.length > 0) {
      target.children[target.children.length - 1].remove();
    }
    target.layoutMode = source.layoutMode;
    if (source.layoutMode !== "NONE") {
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
    } catch (e) {
    }
    const bound = source.boundVariables || {};
    for (const field of Object.keys(bound)) {
      const alias = bound[field];
      if (alias && alias.type === "VARIABLE_ALIAS") {
        const variable = figma.variables.getVariableById(alias.id);
        if (variable) {
          try {
            target.setBoundVariable(field, variable);
          } catch (e) {
          }
        }
      }
    }
    while (source.children.length > 0) {
      target.appendChild(source.children[0]);
    }
    if (source.layoutMode === "NONE") {
      target.resize(source.width, source.height);
    }
    source.remove();
  }
  function updateExistingComponentNode(existingNode, setSpec, entry, manifest, sceneHash) {
    const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
    const isSet = existingNode.type === "COMPONENT_SET";
    const existingVariants = isSet ? existingNode.children.filter(
      (child) => child.type === "COMPONENT"
    ) : [existingNode];
    const matchedIds = /* @__PURE__ */ new Set();
    const newComponents = [];
    let updatedVariants = 0;
    for (const vScene of variantScenes) {
      const match = existingVariants.find(
        (variant) => !matchedIds.has(variant.id) && (variantNameMatches(variant.name, vScene.name, entry.figmaName) || // A lone existing single component is this component's only
        // variant, whatever its scene was called last time.
        !isSet && variantScenes.length === 1)
      );
      if (match) {
        matchedIds.add(match.id);
        const fresh = buildFigmaNodeFromDomScene(vScene, true);
        copyComponentInternals(match, fresh);
        match.name = vScene.name || match.name;
        updatedVariants++;
      } else {
        const created = buildFigmaNodeFromDomScene(vScene, true);
        newComponents.push(created);
      }
    }
    const retainedVariants = existingVariants.filter((variant) => !matchedIds.has(variant.id)).map((variant) => variant.name);
    let node = existingNode;
    if (isSet) {
      const set = existingNode;
      for (const created of newComponents) {
        set.appendChild(created);
      }
      set.name = entry.figmaName;
      if (setSpec.description) set.description = setSpec.description;
    } else if (newComponents.length > 0 && variantScenes.length > 1) {
      try {
        const parent = existingNode.parent || figma.currentPage;
        node = figma.combineAsVariants(
          [existingNode, ...newComponents],
          parent
        );
        node.name = entry.figmaName;
        if (setSpec.description) node.description = setSpec.description;
      } catch (e) {
        for (const created of newComponents) {
          created.name = `${entry.figmaName} (${created.name})`;
        }
        node = existingNode;
      }
    } else {
      const single = existingNode;
      if (variantScenes.length === 1) {
        single.name = `${entry.figmaName} (${variantScenes[0].name || single.name})`;
      }
    }
    stampManifestData(node, entry.componentId, entry.fingerprint, manifest, sceneHash);
    return {
      node,
      createdVariants: newComponents.length,
      updatedVariants,
      retainedVariants
    };
  }
  async function renderCapturedComponents(payload) {
    const manifest = requireValidManifest(payload);
    const sets = Array.isArray(payload?.sets) ? payload.sets : [];
    if (manifest) {
      const registered = new Set(manifest.components.map((c) => c.id));
      const unknown = sets.map((setSpec) => setSpec.componentId).filter((id) => !registered.has(id));
      if (unknown.length > 0) {
        throw new Error(
          `manifest\uC5D0 \uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uCEF4\uD3EC\uB10C\uD2B8\uB294 \uB3D9\uAE30\uD654\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4: ${unknown.join(", ")}`
        );
      }
    }
    try {
      await figma.loadFontAsync({ family: "Inter", style: "Medium" });
      await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    } catch (e) {
    }
    const tokenSync = await syncAllTokens(payload);
    const effectiveManifest = manifest ?? {
      schemaVersion: 1,
      contentHash: "",
      tokens: { ids: [] },
      components: sets.map((setSpec) => ({
        id: setSpec.componentId,
        figma: { componentSetName: pascalCaseId(setSpec.componentId || "Component") }
      }))
    };
    const { existing, nodeById } = collectExistingFigmaComponents();
    const plan = planManifestSync(
      effectiveManifest,
      existing,
      sets.map((setSpec) => setSpec.componentId)
    );
    const entryById = {};
    for (const entry of plan.entries) entryById[entry.componentId] = entry;
    const createdNodes = [];
    const retainedVariants = [];
    const counts = { created: 0, updated: 0, unchanged: 0, adopted: 0 };
    let totalVariants = 0;
    let setPosY = 0;
    for (const node of Object.values(nodeById)) {
      if (node.parent === figma.currentPage) {
        setPosY = Math.max(setPosY, node.y + node.height + 100);
      }
    }
    for (const setSpec of sets) {
      const entry = entryById[setSpec.componentId];
      const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
      totalVariants += variantScenes.length;
      if (!entry) continue;
      const sceneHash = sha256Hex(canonicalStringify(variantScenes));
      const existingNode = entry.existingNodeId ? nodeById[entry.existingNodeId] : null;
      if (existingNode && entry.action !== "create") {
        const storedSceneHash = getPluginDataSafe(existingNode, PLUGIN_DATA_KEYS.sceneHash);
        if (entry.action === "unchanged" && storedSceneHash === sceneHash) {
          stampManifestData(existingNode, entry.componentId, entry.fingerprint, manifest, sceneHash);
          counts.unchanged++;
          createdNodes.push(existingNode);
          continue;
        }
        const result = updateExistingComponentNode(existingNode, setSpec, entry, manifest, sceneHash);
        counts.updated++;
        if (entry.adopt) counts.adopted++;
        for (const name of result.retainedVariants) {
          retainedVariants.push(`${entry.componentId}: ${name}`);
        }
        createdNodes.push(result.node);
        continue;
      }
      const compNodes = buildVariantComponents(setSpec);
      if (compNodes.length > 1) {
        const componentSet = figma.combineAsVariants(compNodes, figma.currentPage);
        componentSet.name = entry.figmaName;
        componentSet.description = setSpec.description || "";
        componentSet.x = 0;
        componentSet.y = setPosY;
        setPosY += componentSet.height + 100;
        stampManifestData(componentSet, entry.componentId, entry.fingerprint, manifest, sceneHash);
        createdNodes.push(componentSet);
        counts.created++;
      } else if (compNodes.length === 1) {
        const single = compNodes[0];
        single.name = `${entry.figmaName} (${single.name})`;
        single.x = 0;
        single.y = setPosY;
        setPosY += single.height + 60;
        stampManifestData(single, entry.componentId, entry.fingerprint, manifest, sceneHash);
        createdNodes.push(single);
        counts.created++;
      }
    }
    if (createdNodes.length > 0) {
      figma.currentPage.selection = createdNodes.filter(
        (node) => node.parent === figma.currentPage
      );
      if (figma.currentPage.selection.length > 0) {
        figma.viewport.scrollAndZoomIntoView(figma.currentPage.selection);
      }
    }
    const removedComponents = manifest ? plan.entries.filter((entry) => entry.action === "removed-report").map((entry) => ({ componentId: entry.componentId, figmaName: entry.figmaName })) : [];
    return {
      setsCount: createdNodes.length,
      variantCount: totalVariants,
      created: counts.created,
      updated: counts.updated,
      unchanged: counts.unchanged,
      adopted: counts.adopted,
      removedComponents,
      retainedVariants,
      removedVariables: tokenSync.removedVariables,
      manifestContentHash: manifest?.contentHash ?? null
    };
  }
  function inspectNode(node) {
    const result = {
      id: node.id,
      name: node.name,
      type: node.type,
      width: node.width,
      height: node.height
    };
    if ("layoutMode" in node) {
      result.layoutMode = node.layoutMode;
      result.paddingTop = node.paddingTop;
      result.paddingRight = node.paddingRight;
      result.paddingBottom = node.paddingBottom;
      result.paddingLeft = node.paddingLeft;
      result.itemSpacing = node.itemSpacing;
    }
    if ("cornerRadius" in node) {
      result.cornerRadius = node.cornerRadius;
    }
    if ("boundVariables" in node) {
      result.boundVariables = node.boundVariables;
    }
    if ("fills" in node && Array.isArray(node.fills)) {
      result.fills = node.fills.map((f) => {
        if (f.type === "SOLID") {
          const hex = ((1 << 24) + (Math.round(f.color.r * 255) << 16) + (Math.round(f.color.g * 255) << 8) + Math.round(f.color.b * 255)).toString(16).slice(1);
          return { type: f.type, color: `#${hex}`, boundVariable: f.boundVariables?.color };
        }
        return { type: f.type };
      });
    }
    if ("strokes" in node && Array.isArray(node.strokes)) {
      result.strokes = node.strokes.map((s) => {
        if (s.type === "SOLID") {
          const hex = ((1 << 24) + (Math.round(s.color.r * 255) << 16) + (Math.round(s.color.g * 255) << 8) + Math.round(s.color.b * 255)).toString(16).slice(1);
          return { type: s.type, color: `#${hex}`, boundVariable: s.boundVariables?.color };
        }
        return { type: s.type };
      });
    }
    if ("children" in node && node.children) {
      result.children = node.children.map((child) => inspectNode(child));
    }
    return result;
  }
  async function updateTokenValue(payload) {
    const { tokenId, value, category, name } = payload;
    const isColor = category === "color" || value.trim().startsWith("#") || value.trim().startsWith("rgb");
    const varName = tokenIdToFigmaVarName(tokenId, category);
    let v = findVariableByTokenId(tokenId, category);
    let primCollection = figma.variables.getLocalVariableCollections().find((c) => c.name === "1. AtomSystem Primitives");
    if (!primCollection) {
      primCollection = figma.variables.createVariableCollection("1. AtomSystem Primitives");
      primCollection.renameMode(primCollection.modes[0].modeId, "Value");
    }
    if (!v) {
      const type = isColor ? "COLOR" : "FLOAT";
      const scopes = isColor ? ["ALL_FILLS", "STROKE_COLOR"] : category === "radius" ? ["CORNER_RADIUS"] : category === "typography" ? ["FONT_SIZE", "FONT_WEIGHT"] : ["GAP", "WIDTH_HEIGHT"];
      v = figma.variables.createVariable(varName, primCollection, type);
      if (name) v.description = name;
      try {
        v.scopes = scopes;
      } catch (e) {
      }
      registerVarAlias([tokenId, varName], v, value);
    }
    const col = figma.variables.getVariableCollectionById(v.variableCollectionId) || primCollection;
    const modeId = col.modes[0].modeId;
    if (v.resolvedType === "COLOR") {
      const rgba = parseCssColor(value);
      if (!rgba) throw new Error(`\uC720\uD6A8\uD558\uC9C0 \uC54A\uC740 \uC0C9\uC0C1 \uAC12\uC785\uB2C8\uB2E4: ${value}`);
      v.setValueForMode(modeId, { r: rgba.r, g: rgba.g, b: rgba.b });
      resolvedValuesMap[tokenId] = value;
    } else if (v.resolvedType === "FLOAT") {
      const px = parsePixel(value);
      if (px === null) throw new Error(`\uC720\uD6A8\uD558\uC9C0 \uC54A\uC740 \uC22B\uC790/px \uAC12\uC785\uB2C8\uB2E4: ${value}`);
      v.setValueForMode(modeId, px);
      resolvedValuesMap[tokenId] = px;
    }
    return { tokenId, varName: v.name, value };
  }
  async function updateSemanticToken(payload) {
    const { key, tokenId, paletteId, paletteValue, themeName } = payload;
    const collections = figma.variables.getLocalVariableCollections();
    let semCollection = collections.find((c) => c.name === "2. AtomSystem Semantic");
    if (!semCollection) {
      semCollection = figma.variables.createVariableCollection("2. AtomSystem Semantic");
    }
    const semVarName = `color/${key}/default`;
    let semVar = findVariableByTokenId(tokenId, "color") || figma.variables.getLocalVariables().find((v) => v.name === semVarName && v.variableCollectionId === semCollection.id) || null;
    if (!semVar) {
      semVar = figma.variables.createVariable(semVarName, semCollection, "COLOR");
      try {
        semVar.scopes = ["ALL_FILLS", "STROKE_COLOR"];
      } catch (e) {
      }
      registerVarAlias([tokenId, semVarName], semVar, paletteValue);
    }
    const targetMode = themeName && semCollection.modes.find((m) => m.name === themeName) || semCollection.modes[0];
    const targetPrim = findVariableByTokenId(paletteId, "color");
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
  function collectMatchingVariantNodes(componentId, variableId) {
    const pascalName = componentId.split("-").map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join("");
    const setTargetName = `AtomSystem / ${pascalName}`;
    const singlePrefix = `AtomSystem / ${componentId} (`;
    const varMatcher = new RegExp(`(^|,\\s*)Variable=${variableId}(,|$)`);
    const matches = [];
    const visit = (node) => {
      if (node.type === "COMPONENT_SET" && (node.name === setTargetName || getPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId) === componentId)) {
        for (const child of node.children) {
          if (child.type === "COMPONENT" && varMatcher.test(child.name)) {
            matches.push(child);
          }
        }
        return;
      }
      if (node.type === "COMPONENT" && (node.name.startsWith(singlePrefix) || varMatcher.test(node.name))) {
        if (node.parent?.type !== "COMPONENT_SET" || node.parent.name === setTargetName || getPluginDataSafe(node.parent, PLUGIN_DATA_KEYS.manifestId) === componentId) {
          if (varMatcher.test(node.name)) matches.push(node);
        }
      }
      if ("children" in node) {
        for (const ch of node.children) {
          visit(ch);
        }
      }
    };
    visit(figma.currentPage);
    return matches;
  }
  async function updateComponentBinding(payload) {
    const { componentId, variableId, propKey, tokenId, value } = payload;
    const variants = collectMatchingVariantNodes(componentId, variableId);
    let updatedCount = 0;
    for (const comp of variants) {
      const isHover = comp.name.includes("Status=hover");
      const isFocus = comp.name.includes("Status=focus");
      const isOutlineOrGhost = /Type=(outline|ghost|link)/i.test(comp.name);
      if (propKey === "background" || propKey === "activeBackground") {
        const targetNode = componentId === "switch" ? comp.findOne((n) => n.name === "SwitchTrack") || comp : comp;
        if ("fills" in targetNode && (!isHover || propKey === "activeBackground") && !isOutlineOrGhost) {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            targetNode.fills = [paint];
            updatedCount++;
          }
        } else if (isOutlineOrGhost && propKey === "background") {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            comp.findAll((n) => n.type === "TEXT").forEach((tn) => {
              tn.fills = [paint];
            });
            if (Array.isArray(comp.strokes) && comp.strokes.length > 0) {
              comp.strokes = [paint];
            }
            updatedCount++;
          }
        }
      } else if (propKey === "hoverBackground") {
        if (isHover && !isOutlineOrGhost) {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            comp.fills = [paint];
            updatedCount++;
          }
        }
      } else if (propKey === "thumbColor") {
        const thumb = comp.findOne((n) => n.name === "Thumb");
        if (thumb && "fills" in thumb) {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            thumb.fills = [paint];
            updatedCount++;
          }
        }
      } else if (propKey === "borderColor" || propKey === "focusBorderColor") {
        const shouldApply = propKey === "focusBorderColor" ? isFocus : !isFocus;
        if (shouldApply && Array.isArray(comp.strokes) && comp.strokes.length > 0) {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            comp.strokes = [paint];
            updatedCount++;
          }
        }
      } else if (propKey === "textColor") {
        if (!isOutlineOrGhost) {
          const paint = makeBoundPaintFromCss(value, tokenId);
          if (paint) {
            const textNodes = comp.findAll((n) => n.type === "TEXT");
            if (textNodes.length > 0) {
              textNodes[0].fills = [paint];
              updatedCount++;
            }
          }
        }
      } else if (propKey === "borderRadius") {
        const px = parsePixel(value);
        if (px !== null && comp.cornerRadius !== 9999) {
          bindFloatProp(comp, "cornerRadius", px, tokenId);
          bindFloatProp(comp, "topLeftRadius", px, tokenId);
          bindFloatProp(comp, "topRightRadius", px, tokenId);
          bindFloatProp(comp, "bottomLeftRadius", px, tokenId);
          bindFloatProp(comp, "bottomRightRadius", px, tokenId);
          updatedCount++;
        }
      } else if (propKey === "paddingX" || propKey === "padding") {
        const px = parsePixel(value);
        if (px !== null) {
          bindFloatProp(comp, "paddingLeft", px, tokenId);
          bindFloatProp(comp, "paddingRight", px, tokenId);
          if (propKey === "padding") {
            bindFloatProp(comp, "paddingTop", px, tokenId);
            bindFloatProp(comp, "paddingBottom", px, tokenId);
          }
          updatedCount++;
        }
      } else if (propKey === "paddingY") {
        const px = parsePixel(value);
        if (px !== null) {
          bindFloatProp(comp, "paddingTop", px, tokenId);
          bindFloatProp(comp, "paddingBottom", px, tokenId);
          updatedCount++;
        }
      }
    }
    return { componentId, variableId, propKey, tokenId, updatedCount };
  }
  function rgbaToHex(c) {
    const toHex = (n) => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, "0");
    const hex = `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
    if (c.a !== void 0 && c.a < 0.999) {
      return `${hex}${toHex(c.a)}`;
    }
    return hex;
  }
  function figmaPrimNameToTokenId(name) {
    if (name === "color/neutral/white") return { id: "--atom-palette-white", category: "color" };
    if (name === "color/neutral/black") return { id: "--atom-palette-black", category: "color" };
    if (name.startsWith("color/")) {
      return {
        id: `--atom-palette-${name.slice("color/".length).replace(/\//g, "-")}`,
        category: "color"
      };
    }
    if (name.startsWith("spacing/")) {
      const key = name.slice("spacing/".length).replace(/\//g, "-");
      return {
        id: /^\d+$/.test(key) ? `--atom-space-${key}` : `--atom-${key}`,
        category: "spacing"
      };
    }
    if (name.startsWith("radius/")) {
      return {
        id: `--atom-radius-${name.slice("radius/".length).replace(/\//g, "-")}`,
        category: "radius"
      };
    }
    if (name.startsWith("typography/weight/")) {
      return {
        id: `--atom-font-weight-${name.slice("typography/weight/".length).replace(/\//g, "-")}`,
        category: "typography"
      };
    }
    if (name.startsWith("typography/size/")) {
      return {
        id: `--atom-typography-${name.slice("typography/size/".length).replace(/\//g, "-")}`,
        category: "typography"
      };
    }
    return null;
  }
  async function exportFigmaVariables() {
    const collections = figma.variables.getLocalVariableCollections();
    const localVars = figma.variables.getLocalVariables();
    const varById = {};
    for (const v of localVars) {
      varById[v.id] = v;
    }
    const primCol = collections.find((c) => c.name === "1. AtomSystem Primitives") || collections[0];
    const semCol = collections.find((c) => c.name === "2. AtomSystem Semantic");
    const paletteUpdates = [];
    const dtcgPalette = {};
    if (primCol) {
      const modeId = primCol.modes[0]?.modeId;
      const primVars = localVars.filter((v) => v.variableCollectionId === primCol.id);
      for (const v of primVars) {
        const mapped = figmaPrimNameToTokenId(v.name);
        if (!mapped || !modeId) continue;
        const raw = v.valuesByMode[modeId];
        let cssVal = "";
        if (v.resolvedType === "COLOR" && raw && typeof raw === "object" && "r" in raw) {
          cssVal = rgbaToHex(raw);
        } else if (v.resolvedType === "FLOAT" && typeof raw === "number") {
          cssVal = v.name.startsWith("typography/weight/") ? String(raw) : `${raw}px`;
        }
        if (!cssVal) continue;
        paletteUpdates.push({
          id: mapped.id,
          name: v.description || v.name,
          category: mapped.category,
          value: cssVal,
          description: v.description || void 0
        });
        dtcgPalette[mapped.id] = {
          $type: mapped.category === "color" ? "color" : "dimension",
          $value: cssVal,
          ...v.description ? { $description: v.description } : {}
        };
      }
    }
    const semanticUpdates = {};
    const modeOverridesByName = {};
    if (semCol) {
      const semVars = localVars.filter((v) => v.variableCollectionId === semCol.id);
      const defaultModeId = semCol.modes[0]?.modeId;
      for (const v of semVars) {
        const parts = v.name.split("/");
        if (parts[0] !== "color" || parts.length < 3) continue;
        const key = parts[1];
        const state = parts[2];
        for (const mode of semCol.modes) {
          const raw = v.valuesByMode[mode.modeId];
          let resolvedPalId = "";
          if (raw && typeof raw === "object" && "type" in raw && raw.type === "VARIABLE_ALIAS") {
            const targetVar = varById[raw.id];
            if (targetVar) {
              const mappedTarget = figmaPrimNameToTokenId(targetVar.name);
              if (mappedTarget) resolvedPalId = mappedTarget.id;
            }
          } else if (raw && typeof raw === "object" && "r" in raw) {
            resolvedPalId = rgbaToHex(raw);
          }
          if (!resolvedPalId) continue;
          if (mode.modeId === defaultModeId && (state === "default" || state === "hover" || state === "subtle")) {
            semanticUpdates[key] = semanticUpdates[key] || {};
            semanticUpdates[key][state] = resolvedPalId;
          }
          if (state === "default") {
            modeOverridesByName[mode.name] = modeOverridesByName[mode.name] || {};
            modeOverridesByName[mode.name][key] = resolvedPalId;
          }
        }
      }
    }
    return {
      paletteCount: paletteUpdates.length,
      semanticCount: Object.keys(semanticUpdates).length,
      modesCount: semCol ? semCol.modes.length : primCol ? 1 : 0,
      paletteUpdates,
      semanticUpdates,
      modeOverridesByName,
      dtcgDocument: {
        $schema: "https://design-tokens.github.io/community-group/format/",
        exportedFrom: "AtomSystem Studio for Figma",
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        palette: dtcgPalette,
        semantic: semanticUpdates,
        themes: modeOverridesByName
      }
    };
  }
  figma.ui.onmessage = async (msg) => {
    try {
      if (msg.type === "SYNC_ALL_TOKENS") {
        const result = await syncAllTokens(msg.payload);
        figma.ui.postMessage({ type: "SYNC_TOKENS_SUCCESS", payload: result });
        figma.notify(`\u2705 ${result.count}\uAC1C \uD1A0\uD070 Variables (${result.modesCount}\uAC1C \uD14C\uB9C8 \uBAA8\uB4DC) \uB3D9\uAE30\uD654 \uC644\uB8CC!`);
      } else if (msg.type === "UPDATE_TOKEN_VALUE") {
        const result = await updateTokenValue(msg.payload);
        figma.ui.postMessage({ type: "UPDATE_TOKEN_SUCCESS", payload: result });
      } else if (msg.type === "UPDATE_SEMANTIC_TOKEN") {
        const result = await updateSemanticToken(msg.payload);
        figma.ui.postMessage({ type: "UPDATE_TOKEN_SUCCESS", payload: result });
      } else if (msg.type === "UPDATE_COMPONENT_BINDING") {
        const result = await updateComponentBinding(msg.payload);
        figma.ui.postMessage({ type: "UPDATE_COMPONENT_BINDING_SUCCESS", payload: result });
        if (result.updatedCount > 0) {
          figma.notify(`\u{1F517} ${result.componentId}.${result.propKey} \u2794 ${result.tokenId} (${result.updatedCount}\uAC1C \uBCC0\uD615 \uBC18\uC601)`);
        }
      } else if (msg.type === "APPLY_TOKEN_TO_SELECTION") {
        const result = await applyTokenToSelection(msg.payload);
        figma.ui.postMessage({ type: "APPLY_TOKEN_SUCCESS", payload: result });
        figma.notify(`\u{1F3AF} [${result.tokenId}] \uD1A0\uD070\uC774 \uC120\uD0DD\uD55C \uB808\uC774\uC5B4\uC5D0 \uBC14\uC778\uB529\uB418\uC5C8\uC2B5\uB2C8\uB2E4.`);
      } else if (msg.type === "RENDER_CAPTURED_COMPONENTS") {
        const result = await renderCapturedComponents(msg.payload);
        figma.ui.postMessage({ type: "GENERATE_COMPONENTS_SUCCESS", payload: result });
        figma.notify(`\u{1F680} Studio \uC2E4\uC81C DOM \uAE30\uBC18 ${result.setsCount}\uAC1C \uCEF4\uD3EC\uB10C\uD2B8 (${result.variantCount}\uAC1C \uBCC0\uD615) \uC0DD\uC131 \uC644\uB8CC!`);
      } else if (msg.type === "EXPORT_FIGMA_VARIABLES") {
        const result = await exportFigmaVariables();
        figma.ui.postMessage({
          type: "EXPORT_FIGMA_VARIABLES_RESULT",
          payload: { ...result, pushToStudio: !!msg.payload?.pushToStudio, downloadJson: !!msg.payload?.downloadJson }
        });
        figma.notify(`\u{1F4E4} Figma Variables \uCD94\uCD9C \uC644\uB8CC (${result.paletteCount}\uAC1C \uD314\uB808\uD2B8 \xB7 ${result.semanticCount}\uAC1C \uC2DC\uB9E8\uD2F1)`);
      } else if (msg.type === "INSPECT_SELECTION") {
        const selection = figma.currentPage.selection;
        if (selection.length === 0) {
          figma.notify("\u26A0\uFE0F \uAC80\uC0AC\uD560 \uB808\uC774\uC5B4\uB97C \uBA3C\uC800 \uC120\uD0DD\uD574\uC8FC\uC138\uC694.");
          return;
        }
        const data = selection.map((node) => inspectNode(node));
        figma.ui.postMessage({ type: "INSPECT_SELECTION_RESULT", payload: data });
        figma.notify(`\u{1F50D} ${selection.length}\uAC1C \uB178\uB4DC \uC815\uBCF4\uAC00 \uD074\uB9BD\uBCF4\uB4DC\uB85C \uCD94\uCD9C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.`);
      }
    } catch (err) {
      figma.ui.postMessage({ type: "ERROR", error: err.message });
      figma.notify(`\u274C \uC624\uB958: ${err.message}`, { error: true });
    }
  };
})();
