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
    tokenId: "atomManifestTokenId",
    variantNames: "atomManifestVariantNames",
    syncMode: "atomManifestSyncMode"
  };
  var VARIANT_NAMES_STAMP_VERSION = 1;
  var MAX_VARIANT_NAMES_STAMP_COUNT = 512;
  var MAX_VARIANT_NAME_LENGTH = 256;
  var MAX_VARIANT_NAMES_STAMP_LENGTH = 16384;
  function canonicalVariantNames(names) {
    if (!Array.isArray(names)) return [];
    const unique = /* @__PURE__ */ new Set();
    for (const name of names) {
      if (typeof name === "string" && name.trim().length > 0) unique.add(name);
    }
    return [...unique].sort();
  }
  function encodeVariantNamesStamp(names) {
    const canonical = canonicalVariantNames(names);
    if (canonical.length > MAX_VARIANT_NAMES_STAMP_COUNT) return null;
    if (canonical.some((name) => name.length > MAX_VARIANT_NAME_LENGTH)) return null;
    const encoded = JSON.stringify({ v: VARIANT_NAMES_STAMP_VERSION, names: canonical });
    return encoded.length <= MAX_VARIANT_NAMES_STAMP_LENGTH ? encoded : null;
  }
  function decodeVariantNamesStamp(raw) {
    if (!raw || raw.length > MAX_VARIANT_NAMES_STAMP_LENGTH) return void 0;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return void 0;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
    const record = parsed;
    if (record.v !== VARIANT_NAMES_STAMP_VERSION) return void 0;
    if (!Array.isArray(record.names)) return void 0;
    if (record.names.length > MAX_VARIANT_NAMES_STAMP_COUNT) return void 0;
    if (record.names.some(
      (name) => typeof name !== "string" || name.trim().length === 0 || name.length > MAX_VARIANT_NAME_LENGTH
    )) {
      return void 0;
    }
    return canonicalVariantNames(record.names);
  }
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
  function validateAtomManifest(input, options) {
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
      for (const component of manifest.components) {
        if (!component || typeof component.id !== "string") continue;
        if (component.origin !== void 0 && component.origin !== "local" && component.origin !== "package") {
          errors.push(
            `manifest component ${component.id} has unknown origin "${String(component.origin)}" (expected "local" or "package")`
          );
        }
        if (component.composedOf !== void 0) {
          if (!Array.isArray(component.composedOf) || component.composedOf.some((dep) => typeof dep !== "string" || !dep)) {
            errors.push(`manifest component ${component.id} composedOf must be an array of component ids`);
          } else {
            for (const dep of component.composedOf) {
              if (dep === component.id) {
                errors.push(`manifest component ${component.id} composedOf lists itself`);
              } else if (!seen.has(dep)) {
                errors.push(
                  `manifest component ${component.id} composedOf references "${dep}", which is not in the manifest; regenerate it with \`atomsystem manifest\``
                );
              }
            }
          }
        }
      }
    }
    if (typeof manifest.contentHash !== "string" || !manifest.contentHash) {
      errors.push("manifest.contentHash is missing");
    } else if (errors.length === 0 && !options?.trustedDerivedManifest) {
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
        sourceHash: component.sourceHash ?? null,
        slots: component.slots ?? null,
        origin: component.origin ?? null,
        composedOf: [...component.composedOf ?? []].sort(),
        props: [...component.props ?? []].sort(),
        requiredProps: [...component.requiredProps ?? []].sort()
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
  function slotHostFrameName(slot) {
    return `slot:${slot}`;
  }
  function planSlotHostFrames(slots, existingDescendantNames = []) {
    const existing = new Set(existingDescendantNames);
    const seen = /* @__PURE__ */ new Set();
    const specs = [];
    for (const raw of slots ?? []) {
      const slot = typeof raw === "string" ? raw.trim() : "";
      if (!slot || seen.has(slot) || /[\s:/]/.test(slot)) continue;
      seen.add(slot);
      const present = existing.has(slotHostFrameName(slot)) || existing.has(`slot/${slot}`) || existing.has(`AtomSlot / ${slot}`);
      specs.push({ slot, frameName: slotHostFrameName(slot), action: present ? "present" : "create" });
    }
    return specs;
  }
  function planCompositeSync(manifest, requestedIds, mode) {
    const byId = new Map(manifest.components.map((c) => [c.id, c]));
    const requested = [...new Set(requestedIds)].filter((id) => byId.has(id));
    const requestedSet = new Set(requested);
    const errors = [];
    const entries = [];
    const state = /* @__PURE__ */ new Map();
    const visit = (id, trail) => {
      if (state.get(id) === "done") return;
      if (state.get(id) === "visiting") {
        errors.push(`composedOf cycle detected: ${[...trail, id].join(" -> ")}`);
        return;
      }
      state.set(id, "visiting");
      const component = byId.get(id);
      const dependencies = [...new Set(component?.composedOf ?? [])];
      for (const dep of dependencies) {
        if (requestedSet.has(dep)) visit(dep, [...trail, id]);
      }
      state.set(id, "done");
      entries.push({
        componentId: id,
        mode: mode === "instances" && component?.origin === "local" && dependencies.length > 0 ? "instances" : "component-set",
        dependencies,
        unselectedDependencies: dependencies.filter((dep) => !requestedSet.has(dep))
      });
    };
    for (const id of requested) visit(id, []);
    return { entries, errors };
  }

  // src/batchSync.ts
  var DEFAULT_BATCH_SIZE = 8;
  function planBatchSync(items, options = {}) {
    const batchSize = Math.max(1, Math.floor(options.batchSize ?? DEFAULT_BATCH_SIZE));
    const completed = new Set(options.completedIds ?? []);
    const skippedIds = [];
    const seen = /* @__PURE__ */ new Set();
    const pending = [];
    for (const item of items) {
      if (seen.has(item.componentId)) continue;
      seen.add(item.componentId);
      if (completed.has(item.componentId)) {
        skippedIds.push(item.componentId);
      } else {
        pending.push(item);
      }
    }
    const batches = [];
    for (let i = 0; i < pending.length; i += batchSize) {
      batches.push(pending.slice(i, i + batchSize));
    }
    return { batches, skippedIds, totalItems: seen.size, batchSize };
  }
  function summarizeBatchResults(results) {
    const counts = {
      created: 0,
      updated: 0,
      unchanged: 0,
      failed: 0
    };
    const failures = [];
    const completedIds = [];
    for (const result of results) {
      counts[result.status]++;
      if (result.status === "failed") {
        failures.push({ componentId: result.componentId, error: result.error ?? "unknown error" });
      } else {
        completedIds.push(result.componentId);
      }
    }
    return { counts, failures, completedIds, complete: failures.length === 0 };
  }
  async function runBatchSync(plan, handler, onProgress) {
    const results = [];
    const total = plan.batches.reduce((sum, batch) => sum + batch.length, 0);
    let done = 0;
    for (const batch of plan.batches) {
      for (const item of batch) {
        try {
          results.push({ componentId: item.componentId, status: await handler(item) });
        } catch (error) {
          results.push({
            componentId: item.componentId,
            status: "failed",
            error: error instanceof Error ? error.message : String(error)
          });
        }
        done++;
      }
      onProgress?.(done, total);
    }
    return summarizeBatchResults(results);
  }
  function batchProgressPercent(done, total) {
    if (total <= 0) return 100;
    return Math.min(100, Math.max(0, Math.round(done / total * 100)));
  }
  function formatBatchProgressLine(done, total) {
    return `\u23F3 \uC77C\uAD04 \uB3D9\uAE30\uD654 \uC9C4\uD589 \uC911: ${done}/${total} (${batchProgressPercent(done, total)}%)`;
  }

  // src/componentAliases.ts
  var COMPONENT_NAME_ALIASES = {
    dialog: "modal",
    popup: "modal",
    drawer: "offcanvas",
    dropdown: "dropdown-menu",
    chip: "badge",
    tag: "badge",
    divider: "separator",
    figure: "media",
    "text-field": "input",
    textfield: "input",
    "icon-button": "button",
    // SideMenu.tsx is only a re-export of Sidebar (which itself exports
    // the SideMenu names); it was also registered as a 44th component in
    // the install map while the manifest listed 43, so `list` advertised
    // it and plans rejected it. One registered id: sidebar.
    sidemenu: "sidebar",
    "side-menu": "sidebar"
  };
  function normalizeComponentNameInput(input) {
    const base = input.trim().split("/").filter(Boolean).pop() ?? "";
    const stem = base.replace(/\.tsx?$/i, "");
    return stem.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").replace(/[\s_]+/g, "-").toLowerCase();
  }
  function resolveComponentAlias(input, registeredIds) {
    const registered = new Set(registeredIds);
    const kebab = normalizeComponentNameInput(input);
    if (registered.has(kebab)) return kebab;
    const alias = COMPONENT_NAME_ALIASES[kebab];
    if (alias && registered.has(alias)) return alias;
    const squashed = kebab.replace(/-/g, "");
    for (const id of registered) {
      if (id.replace(/-/g, "") === squashed) return id;
    }
    return null;
  }

  // src/tokenAliases.ts
  var SEGMENT_SYNONYMS = {
    spacing: "space",
    colour: "color",
    background: "bg"
  };
  function normalizeTokenRefInput(input) {
    let ref = input.trim();
    const varMatch = ref.match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/);
    if (varMatch) ref = varMatch[1];
    return ref.replace(/^--/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").replace(/[._\s]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
  }
  function resolveTokenAlias(input, registeredIds) {
    const registered = new Set(registeredIds);
    const norm = normalizeTokenRefInput(input);
    if (!norm) return null;
    const segments = norm.split("-");
    const synonym = segments.map((s) => SEGMENT_SYNONYMS[s] ?? s).join("-");
    const bases = [.../* @__PURE__ */ new Set([norm, synonym])];
    const candidates = [];
    for (const base of bases) {
      candidates.push(`--${base}`);
      if (!base.startsWith("atom-")) candidates.push(`--atom-${base}`);
      if (!base.startsWith("palette-") && !base.startsWith("atom-")) {
        candidates.push(`--atom-palette-${base}`);
      }
    }
    const hits = [...new Set(candidates)].filter((c) => registered.has(c));
    return hits.length === 1 ? hits[0] : null;
  }
  function tokenSuffixCandidates(input, registeredIds) {
    const norm = normalizeTokenRefInput(input);
    if (!norm || norm.includes("-")) return [];
    return [...registeredIds].filter((id) => id.endsWith(`-${norm}`)).sort();
  }
  var TOKEN_FAMILY_TYPES = {
    palette: "color",
    color: "color",
    bg: "color",
    text: "color",
    border: "color",
    space: "length",
    layout: "length",
    radius: "length",
    container: "length",
    measure: "length",
    breakpoint: "length",
    typography: "length",
    font: "other",
    shadow: "other",
    duration: "other",
    ease: "other"
  };
  var LAYOUT_SLOT_TYPES = {
    gapToken: "length",
    paddingToken: "length",
    radiusToken: "length",
    backgroundToken: "color"
  };
  function tokenFamilyMismatch(ref, slotType) {
    const family = ref.match(/^--atom-([a-z]+)-/)?.[1];
    if (!family) return null;
    const tokenType = TOKEN_FAMILY_TYPES[family];
    if (!tokenType || tokenType === slotType) return null;
    return { family, tokenType };
  }
  function layoutTokenTypeMismatch(key, ref) {
    const slotType = LAYOUT_SLOT_TYPES[key];
    if (!slotType) return null;
    const mismatch = tokenFamilyMismatch(ref, slotType);
    if (!mismatch) return null;
    const example = slotType === "length" ? "--atom-space-4" : "--atom-color-primary-subtle";
    return `${key} needs a ${slotType} token (e.g. "${example}"), but "${ref}" is a ${mismatch.tokenType === "other" ? mismatch.family : mismatch.tokenType} token; the declaration would be dropped and the layout would silently not apply`;
  }
  function propTokenTypeMismatch(key, ref, slotType) {
    const mismatch = tokenFamilyMismatch(ref, slotType);
    if (!mismatch) return null;
    const example = slotType === "length" ? "--atom-container-sm" : "--atom-color-primary";
    return `prop "${key}" needs a ${slotType} token (e.g. "var(${example})"), but "${ref}" is a ${mismatch.tokenType === "other" ? mismatch.family : mismatch.tokenType} token; the declaration would be dropped and the value would silently not apply`;
  }

  // src/nameSuggestion.ts
  function nearestName(input, candidates) {
    const a = input.toLowerCase();
    let best = null;
    let bestDist = Infinity;
    for (const candidate of candidates) {
      const b = candidate.toLowerCase();
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 0; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
      }
      const dist = b.startsWith(a) || a.startsWith(b) ? Math.min(dp[a.length][b.length], 2) : dp[a.length][b.length];
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    const threshold = Math.max(2, Math.floor(a.length / 3));
    return bestDist <= threshold ? best : null;
  }
  function didYouMean(input, candidates) {
    const near = nearestName(input, candidates);
    return near ? `did you mean "${near}"?` : void 0;
  }

  // src/strictJson.ts
  var joinKey = (base, key) => base ? `${base}.${key}` : key;
  function stripUtf8Bom(text) {
    return text.charCodeAt(0) === 65279 ? text.slice(1) : text;
  }
  function decodeAuthoredText(bytes) {
    const isLe = bytes.length >= 2 && bytes[0] === 255 && bytes[1] === 254;
    const isBe = bytes.length >= 2 && bytes[0] === 254 && bytes[1] === 255;
    if (isLe || isBe) {
      let out = "";
      for (let i = 2; i + 1 < bytes.length; i += 2) {
        out += String.fromCharCode(isLe ? bytes[i] | bytes[i + 1] << 8 : bytes[i] << 8 | bytes[i + 1]);
      }
      return stripUtf8Bom(out);
    }
    let binary = "";
    for (let i = 0; i < bytes.length; i += 32768) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    }
    try {
      return stripUtf8Bom(decodeURIComponent(escape(binary)));
    } catch {
      const Decoder = globalThis.TextDecoder;
      if (Decoder) {
        try {
          return stripUtf8Bom(new Decoder("euc-kr", { fatal: true }).decode(bytes));
        } catch {
        }
      }
      return stripUtf8Bom(binary);
    }
  }
  function findDuplicateJsonKeys(rawText) {
    const text = stripUtf8Bom(rawText);
    const duplicates = [];
    const stack = [];
    const top = () => stack[stack.length - 1];
    const valuePath = () => {
      const frame = top();
      if (!frame) return "";
      return frame.kind === "array" ? `${frame.path}[${frame.index}]` : joinKey(frame.path, frame.pendingKey ?? "");
    };
    const afterValue = () => {
      const frame = top();
      if (!frame) return;
      if (frame.kind === "array") frame.index += 1;
      else frame.pendingKey = null;
    };
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === " " || ch === "\n" || ch === "\r" || ch === "	" || ch === ":" || ch === ",") {
        if (ch === "," && top()?.kind === "object") top().expectKey = true;
        i += 1;
        continue;
      }
      if (ch === "{" || ch === "[") {
        stack.push({
          kind: ch === "{" ? "object" : "array",
          path: valuePath(),
          keys: /* @__PURE__ */ new Set(),
          index: 0,
          pendingKey: null,
          expectKey: ch === "{"
        });
        i += 1;
        continue;
      }
      if (ch === "}" || ch === "]") {
        stack.pop();
        afterValue();
        i += 1;
        continue;
      }
      if (ch === '"') {
        let j = i + 1;
        while (j < text.length && text[j] !== '"') {
          if (text[j] === "\\") j += 1;
          j += 1;
        }
        const raw = text.slice(i, j + 1);
        const frame = top();
        if (frame?.kind === "object" && frame.expectKey) {
          let key = raw.slice(1, -1);
          try {
            key = JSON.parse(raw);
          } catch {
          }
          if (frame.keys.has(key)) duplicates.push({ path: joinKey(frame.path, key), key });
          frame.keys.add(key);
          frame.pendingKey = key;
          frame.expectKey = false;
        } else {
          afterValue();
        }
        i = j + 1;
        continue;
      }
      while (i < text.length && !" \n\r	,}]".includes(text[i])) i += 1;
      afterValue();
    }
    return duplicates;
  }

  // src/planOptions.ts
  var PLAN_OPTIONS_EXAMPLE = "ko:\uD55C\uAD6D\uC5B4, ja:\uC77C\uBCF8\uC5B4";
  function disallowedPlanHrefScheme(href) {
    const compact = href.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+/, "");
    const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(compact)?.[1]?.toLowerCase();
    if (!scheme || ["http", "https", "mailto", "tel"].includes(scheme)) return null;
    return scheme;
  }
  function planHrefSchemeError(href, subject) {
    const scheme = disallowedPlanHrefScheme(href);
    return scheme ? `${subject} uses a disallowed URL scheme "${scheme}:"; use http(s), mailto, tel, or a relative path` : null;
  }
  function parsePlanOptions(value, noun = "options", example = PLAN_OPTIONS_EXAMPLE, opts) {
    if (typeof value !== "string" || !value.trim()) {
      return { options: null, error: `${noun} must be a non-empty string like "${example}"` };
    }
    const options = [];
    const seen = /* @__PURE__ */ new Set();
    for (const segment of splitPlanEscaped(value, ",")) {
      const trimmed = segment.trim();
      if (!trimmed) {
        return { options: null, error: `${noun} has an empty entry in "${value}"; write "${example}"` };
      }
      const disabled = trimmed.startsWith("disabled:");
      const entry = disabled ? trimmed.slice("disabled:".length).trim() : trimmed;
      const isClockTime = /^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(entry);
      const labelledClock = isClockTime ? null : /^((?:[01]?\d|2[0-3]):[0-5]\d):(.+)$/.exec(entry);
      const colon = isClockTime ? -1 : entry.indexOf(":");
      const optionValue = labelledClock ? labelledClock[1] : (colon === -1 ? entry : entry.slice(0, colon)).trim();
      let label = labelledClock ? labelledClock[2].trim() : (colon === -1 ? entry : entry.slice(colon + 1)).trim();
      let href;
      if (opts?.allowHref && colon !== -1) {
        const hrefColon = label.indexOf(":");
        if (hrefColon !== -1) {
          const candidate = label.slice(hrefColon + 1).trim();
          if (!candidate) {
            return { options: null, error: `${noun} entry "${trimmed}" has an empty href; write "home:\uD648:/" or drop the last colon` };
          }
          if (/^(\/|#|\?|\.|https?:|mailto:|tel:)/.test(candidate)) {
            href = candidate;
            label = label.slice(0, hrefColon).trim();
            if (/\s/.test(href)) {
              return { options: null, error: `${noun} entry "${trimmed}" has a spaced href; write "home:\uD648:/" or drop the last colon` };
            }
          }
        }
      }
      let badge;
      if (opts?.allowBadge) {
        const bracket = label.match(/^(.*?)\[([^\]]*)\]$/);
        if (bracket) {
          badge = bracket[2].trim();
          if (!badge) {
            return { options: null, error: `${noun} entry "${trimmed}" has an empty badge; write "alerts:\uC54C\uB9BC[3]" or drop the brackets` };
          }
          if (/\s/.test(badge)) {
            return { options: null, error: `${noun} entry "${trimmed}" has a spaced badge; write "alerts:\uC54C\uB9BC[3]"` };
          }
          label = bracket[1].trim();
        }
      }
      if (!optionValue || !label) {
        return { options: null, error: `${noun} entry "${trimmed}" needs both sides of the colon, like "${example.split(",")[0].trim()}"` };
      }
      if (seen.has(optionValue)) {
        return { options: null, error: `${noun} repeats "${optionValue}"; each entry needs a distinct value` };
      }
      seen.add(optionValue);
      options.push({
        value: optionValue,
        label,
        ...disabled ? { disabled: true } : {},
        ...href ? { href } : {},
        ...badge ? { badge } : {}
      });
    }
    return { options, error: null };
  }
  var PLAN_TABS_EXAMPLE = "\uC804\uCCB4 / \uC9C4\uD589 \uC911 / disabled:\uC644\uB8CC";
  function splitPlanSlashLabels(value) {
    const parts = [];
    let current = "";
    for (let i = 0; i < value.length; i += 1) {
      const ch = value[i];
      if (ch === "\\" && (value[i + 1] === "/" || value[i + 1] === "\\")) {
        current += value[i + 1];
        i += 1;
      } else if (ch === "/") {
        parts.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    parts.push(current);
    return parts.map((part) => part.trim()).filter(Boolean);
  }
  function parsePlanTabLabels(value) {
    if (typeof value !== "string" || !value.trim()) {
      return { tabs: null, error: `tabs children must be tab labels like "${PLAN_TABS_EXAMPLE}"` };
    }
    const segments = [];
    let depth = 0;
    let current = "";
    for (let i = 0; i < value.length; i += 1) {
      const ch = value[i];
      if (ch === "\\" && (value[i + 1] === "/" || value[i + 1] === "\\")) {
        current += value[i + 1];
        i += 1;
        continue;
      }
      if (ch === "[") depth += 1;
      if (ch === "]") depth = Math.max(0, depth - 1);
      if (ch === "/" && depth === 0) {
        segments.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    segments.push(current);
    const tabs = [];
    const seen = /* @__PURE__ */ new Set();
    for (const segment of segments) {
      const trimmed = segment.trim();
      const disabled = trimmed.startsWith("disabled:");
      const rest = disabled ? trimmed.slice("disabled:".length).trim() : trimmed;
      const bracket = rest.match(/^(.*?)\[([^\]]*)\]$/);
      const label = (bracket ? bracket[1] : rest).trim();
      const href = bracket ? bracket[2].trim() : void 0;
      if (bracket && !href) {
        return { tabs: null, error: `tabs tab "${label}" has an empty href in "${value}"; write "\uD504\uB85C\uD544[/settings/profile]" or drop the brackets` };
      }
      if (href) {
        const schemeError = planHrefSchemeError(href, `tabs tab "${label}" href`);
        if (schemeError) return { tabs: null, error: schemeError };
      }
      if (!label) {
        return { tabs: null, error: `tabs has an empty tab label in "${value}"; write "${PLAN_TABS_EXAMPLE}"` };
      }
      if (seen.has(label)) {
        return { tabs: null, error: `tabs repeats "${label}"; each tab needs a distinct label` };
      }
      seen.add(label);
      tabs.push({ label, ...href ? { href } : {}, ...disabled ? { disabled: true } : {} });
    }
    if (tabs.every((t) => t.disabled)) {
      return { tabs: null, error: 'every tab is disabled; at least one tab must stay selectable, remove a "disabled:" prefix' };
    }
    return { tabs, error: null };
  }
  function parsePlanChartData(value) {
    const example = "1\uC6D4:120, 2\uC6D4:180";
    if (typeof value !== "string" || !value.trim()) {
      return { points: null, error: `data must be a non-empty string like "${example}"` };
    }
    const points = [];
    const seen = /* @__PURE__ */ new Set();
    for (const segment of splitPlanEscaped(value, ",")) {
      const trimmed = segment.trim();
      const colon = trimmed.lastIndexOf(":");
      const label = colon === -1 ? "" : trimmed.slice(0, colon).trim();
      const raw = colon === -1 ? "" : trimmed.slice(colon + 1).trim();
      const num = raw === "" ? NaN : Number(raw);
      if (!label || !Number.isFinite(num)) {
        return {
          points: null,
          error: `data entry "${trimmed}" must be "label:number" like "${example.split(",")[0].trim()}"`
        };
      }
      if (seen.has(label)) {
        return { points: null, error: `data repeats "${label}"; each entry needs a distinct label` };
      }
      seen.add(label);
      points.push({ label, value: num });
    }
    return { points, error: null };
  }
  var PLAN_TREE_HREF_LIKE = /^(\/|#|\?|\.\.?\/|[a-z][a-z0-9+.-]*:\/\/|mailto:|tel:)/i;
  function parsePlanTreeData(value) {
    const example = "src:/src > lib:/src/lib, README";
    if (typeof value !== "string" || !value.trim()) {
      return { nodes: null, error: `data must be a non-empty string like "${example}"` };
    }
    const roots = [];
    for (const segment of splitPlanEscaped(value, ",")) {
      const parts = segment.split(">").map((p) => p.trim());
      if (parts.some((p) => !p)) {
        return {
          nodes: null,
          error: `data entry "${segment.trim()}" has an empty path segment; write "${example}"`
        };
      }
      let level = roots;
      let prefix = "";
      for (const part of parts) {
        const disabled = part.startsWith("disabled:");
        const entry = disabled ? part.slice("disabled:".length).trim() : part;
        let label = entry;
        let href;
        const colon = entry.indexOf(":");
        if (colon !== -1) {
          const rest = entry.slice(colon + 1);
          if (!rest.trim()) {
            return {
              nodes: null,
              error: `data entry "${part}" has an empty href; write "label:/href" or drop the colon`
            };
          }
          if (PLAN_TREE_HREF_LIKE.test(rest.trim())) {
            const schemeError = planHrefSchemeError(rest.trim(), `data entry "${part}" href`);
            if (schemeError) return { nodes: null, error: schemeError };
            href = rest.trim();
            label = entry.slice(0, colon).trim();
            if (!label || /\s/.test(href)) {
              return {
                nodes: null,
                error: `data entry "${part}" has an empty label or spaced href; write "label:/href"`
              };
            }
          }
        }
        if (!label) {
          return {
            nodes: null,
            error: `data entry "${segment.trim()}" has an empty path segment; write "${example}"`
          };
        }
        prefix = prefix ? `${prefix}/${label}` : label;
        let node = level.find((n) => n.id === prefix);
        if (!node) {
          node = { id: prefix, label };
          level.push(node);
        }
        if (href) {
          if (node.href && node.href !== href) {
            return {
              nodes: null,
              error: `data node "${prefix}" is given two hrefs ("${node.href}" and "${href}"); keep one`
            };
          }
          node.href = href;
        }
        if (disabled) node.disabled = true;
        node.children ?? (node.children = []);
        level = node.children;
      }
    }
    const prune = (nodes) => nodes.map((n) => {
      const children = n.children && n.children.length > 0 ? prune(n.children) : void 0;
      return {
        id: n.id,
        label: n.label,
        ...n.href ? { href: n.href } : {},
        ...n.disabled ? { disabled: true } : {},
        ...children ? { children } : {}
      };
    });
    return { nodes: prune(roots), error: null };
  }
  var PLAN_TABLE_COLUMNS_EXAMPLE = "\uC774\uB984, \uC0C1\uD0DC, \uAC00\uC785\uC77C";
  var PLAN_TABLE_ROWS_EXAMPLE = "\uD64D\uAE38\uB3D9, \uD65C\uC131, 2026-01-01; \uAE40\uC601\uD76C, \uB300\uAE30, 2026-02-01";
  function splitPlanEscaped(value, delimiter, unescape = true) {
    const parts = [];
    let current = "";
    for (let i = 0; i < value.length; i += 1) {
      const ch = value[i];
      if (ch === "\\" && i + 1 < value.length && ",;\\".includes(value[i + 1])) {
        current += ch + value[i + 1];
        i += 1;
      } else if (ch === delimiter) {
        parts.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    parts.push(current);
    return unescape ? parts.map((part) => part.replace(/\\([,;\\])/g, "$1")) : parts;
  }
  function parsePlanTable(columnsValue, rowsValue) {
    let columns = null;
    if (columnsValue !== void 0) {
      if (typeof columnsValue !== "string" || !columnsValue.trim()) {
        return {
          table: null,
          prop: "columns",
          error: `columns must be a non-empty string like "${PLAN_TABLE_COLUMNS_EXAMPLE}"`
        };
      }
      columns = splitPlanEscaped(columnsValue, ",").map((entry) => {
        const text = entry.trim();
        const match = /^sort(?:-(asc|desc))?:\s*(.*)$/.exec(text);
        if (!match) return { label: text, sortable: false, sortDirection: null };
        return {
          label: match[2].trim(),
          sortable: true,
          sortDirection: match[1] ?? null
        };
      });
      if (columns.some((c) => !c.label)) {
        return {
          table: null,
          prop: "columns",
          error: `columns has an empty entry in "${columnsValue}"; write "${PLAN_TABLE_COLUMNS_EXAMPLE}" (prefix a sortable column with "sort:", the sorted one with "sort-asc:" or "sort-desc:")`
        };
      }
      if (columns.filter((c) => c.sortDirection).length > 1) {
        return {
          table: null,
          prop: "columns",
          error: `columns marks more than one sorted column in "${columnsValue}"; keep one "sort-asc:"/"sort-desc:" and write the rest as "sort:"`
        };
      }
    }
    let rows = null;
    if (rowsValue !== void 0) {
      if (typeof rowsValue !== "string" || !rowsValue.trim()) {
        return {
          table: null,
          prop: "rows",
          error: `rows must be a non-empty string like "${PLAN_TABLE_ROWS_EXAMPLE}"`
        };
      }
      rows = splitPlanEscaped(rowsValue, ";", false).map(
        (row) => splitPlanEscaped(row, ",").map((cell) => cell.trim())
      );
      const expected = columns?.length ?? rows[0].length;
      for (let i = 0; i < rows.length; i += 1) {
        if (rows[i].every((cell) => !cell)) {
          return {
            table: null,
            prop: "rows",
            error: `rows entry ${i + 1} is empty; separate rows with ";" like "${PLAN_TABLE_ROWS_EXAMPLE}"`
          };
        }
        if (rows[i].length !== expected) {
          return {
            table: null,
            prop: "rows",
            error: columns ? `rows entry ${i + 1} has ${rows[i].length} cells but columns has ${expected}; write "${PLAN_TABLE_ROWS_EXAMPLE}" (escape a comma/semicolon inside a cell as "\\," / "\\;", e.g. "\u20A9120\\,000")` : `rows entry ${i + 1} has ${rows[i].length} cells but the first row has ${expected}; every row needs the same cell count`
          };
        }
      }
    }
    return { table: { columns, rows }, error: null };
  }
  function isPlanDateString(value) {
    if (typeof value !== "string") return false;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const [, y, m, d] = match.map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }
  var PLAN_FOOTER_COLUMNS_EXAMPLE = "\uC81C\uD488:\uAE30\uB2A5=/features,\uAC00\uACA9=/pricing; \uD68C\uC0AC:\uC18C\uAC1C=/about,\uCC44\uC6A9=/careers";
  function parsePlanFooterColumns(value) {
    if (typeof value !== "string" || !value.trim()) {
      return { columns: null, error: `columns must be a non-empty string like "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` };
    }
    const columns = [];
    for (const group of splitPlanEscaped(value, ";", false)) {
      const trimmed = group.trim();
      if (!trimmed) {
        return { columns: null, error: `columns has an empty group in "${value}"; separate groups with ";" like "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` };
      }
      const colon = trimmed.indexOf(":");
      const title = (colon === -1 ? "" : trimmed.slice(0, colon)).trim().replace(/\\([,;\\])/g, "$1");
      const rest = colon === -1 ? "" : trimmed.slice(colon + 1).trim();
      if (!title || !rest) {
        return { columns: null, error: `columns group "${trimmed}" needs a title and links, like "\uC81C\uD488:\uAE30\uB2A5=/features"` };
      }
      const links = [];
      for (const entry of splitPlanEscaped(rest, ",")) {
        const link = entry.trim();
        const eq = link.indexOf("=");
        const label = (eq === -1 ? "" : link.slice(0, eq)).trim();
        const href = (eq === -1 ? "" : link.slice(eq + 1)).trim();
        if (!label || !href || /\s/.test(href)) {
          return { columns: null, error: `columns link "${link}" needs both sides of "=", like "\uAE30\uB2A5=/features"` };
        }
        const schemeError = planHrefSchemeError(href, `columns link "${link}"`);
        if (schemeError) return { columns: null, error: schemeError };
        links.push({ label, href });
      }
      columns.push({ title, links });
    }
    return { columns, error: null };
  }

  // src/compositionPlan.ts
  var PLAN_TEXT_PROPS = /* @__PURE__ */ new Set([
    "children",
    "title",
    "description",
    "label",
    "placeholder",
    "trigger",
    "content",
    "caption",
    "fallback",
    "src",
    "alt",
    "href",
    "rel",
    "name",
    "id",
    "error",
    "helperText",
    "emptyText",
    "loadingText",
    "removeLabel",
    "regionLabel",
    "pageHrefTemplate",
    "active",
    "selectedId",
    "aria-label",
    "aria-describedby",
    "aria-labelledby"
  ]);
  var PLAN_TOKEN_REF_TEXT_PROPS = /* @__PURE__ */ new Set([
    ...PLAN_TEXT_PROPS,
    "brand",
    "copyright",
    "separator"
  ]);
  var ATOM_TOKEN_REF_VALUE = /^\s*(?:var\(\s*)?--atom-[a-z0-9-]+/i;
  var COMMON_PROPS = [
    "variant",
    "variable",
    "componentType",
    "type",
    "size",
    "status",
    "children",
    "className"
  ];
  var COMPONENT_SIZES = {
    avatar: ["sm", "md", "lg"],
    button: ["sm", "md", "lg"],
    container: ["sm", "md", "lg", "xl", "2xl", "full"],
    modal: ["sm", "md", "lg", "xl", "2xl"],
    nav: ["sm", "md", "lg"],
    offcanvas: ["sm", "md", "lg", "full"],
    rating: ["sm", "md", "lg"],
    sidebar: ["sm", "md", "lg"],
    "theme-switcher": ["sm", "md", "lg"],
    "toggle-group": ["sm", "md"],
    "token-select": ["sm", "md", "lg"],
    // Typography sizes are visual scale names, not sm/md/lg: Heading maps
    // onto the display/heading classes, Text onto lead/body/small/caption.
    heading: ["display-lg", "display-md", "display-sm", "h1", "h2", "h3", "h4"],
    text: ["lead", "body", "small", "caption"]
  };
  var COMPONENTS_WITH_VARIABLE = /* @__PURE__ */ new Set([
    "alert",
    "badge",
    "button",
    "card",
    "input",
    "navbar",
    "sheet",
    "sidebar"
  ]);
  var COMPONENTS_WITH_COMPONENT_TYPE = /* @__PURE__ */ new Set([
    "alert",
    "badge",
    "button",
    "card",
    "chart",
    "container",
    "input",
    "layout",
    "offcanvas",
    "sheet",
    "sidebar",
    "theme-switcher",
    "toast",
    "token-select",
    "tree"
  ]);
  var GENERIC_COMPONENT_TYPES = /* @__PURE__ */ new Set(["default-type", "outlined-type"]);
  function componentSupportsVariable(component) {
    return component.planAxes?.variable ?? COMPONENTS_WITH_VARIABLE.has(component.id);
  }
  function componentSupportsComponentType(component) {
    return component.planAxes?.componentType ?? COMPONENTS_WITH_COMPONENT_TYPE.has(component.id);
  }
  function componentPlanSizes(component) {
    const sizes = component.planAxes?.sizes ?? COMPONENT_SIZES[component.id];
    return sizes && sizes.length > 0 ? sizes : void 0;
  }
  var KNOWN_INPUT_TYPES = ["text", "email", "password", "search", "tel", "url", "number", "date", "time", "datetime-local", "month", "week", "file"];
  var KNOWN_BUTTON_TYPES = ["button", "submit", "reset"];
  var KNOWN_LINK_TARGETS = ["_self", "_blank", "_parent", "_top"];
  var KNOWN_CHART_TYPES = ["line", "bar", "area"];
  var KNOWN_PRESENCES = ["online", "offline", "busy"];
  var KNOWN_ACCORDION_MODES = ["single", "multiple"];
  var KNOWN_ORIENTATIONS = ["horizontal", "vertical"];
  var KNOWN_LOCALES = ["ko", "en", "ja"];
  var KNOWN_DIRS = ["ltr", "rtl", "auto"];
  var KNOWN_INPUT_MODES = ["none", "text", "decimal", "numeric", "tel", "search", "email", "url"];
  var KNOWN_ENTER_KEY_HINTS = ["enter", "done", "go", "next", "previous", "search", "send"];
  var KNOWN_AUTO_CAPITALIZE = ["off", "none", "on", "sentences", "words", "characters"];
  var KNOWN_AUTO_CORRECT = ["on", "off"];
  var KNOWN_AUTOFILL_FIELDS = [
    "name",
    "honorific-prefix",
    "given-name",
    "additional-name",
    "family-name",
    "honorific-suffix",
    "nickname",
    "username",
    "new-password",
    "current-password",
    "one-time-code",
    "organization-title",
    "organization",
    "street-address",
    "address-line1",
    "address-line2",
    "address-line3",
    "address-level4",
    "address-level3",
    "address-level2",
    "address-level1",
    "country",
    "country-name",
    "postal-code",
    "cc-name",
    "cc-given-name",
    "cc-additional-name",
    "cc-family-name",
    "cc-number",
    "cc-exp",
    "cc-exp-month",
    "cc-exp-year",
    "cc-csc",
    "cc-type",
    "transaction-currency",
    "transaction-amount",
    "language",
    "bday",
    "bday-day",
    "bday-month",
    "bday-year",
    "sex",
    "url",
    "photo",
    "tel",
    "tel-country-code",
    "tel-national",
    "tel-area-code",
    "tel-local",
    "tel-local-prefix",
    "tel-local-suffix",
    "tel-extension",
    "email",
    "impp"
  ];
  var AUTOFILL_CONTACT_TYPES = ["home", "work", "mobile", "fax", "pager"];
  function isAutofillContactField(field) {
    return field === "email" || field === "impp" || field === "tel" || field.startsWith("tel-");
  }
  function autofillTokenError(value) {
    const tokens = value.split(/\s+/).filter(Boolean);
    const lower = tokens.map((t) => t.toLowerCase());
    if (lower.length === 1 && (lower[0] === "on" || lower[0] === "off")) return null;
    let i = 0;
    if (lower[i]?.startsWith("section-")) {
      if (lower[i].length === "section-".length) return tokens[i];
      i += 1;
    }
    if (lower[i] === "shipping" || lower[i] === "billing") i += 1;
    let contactType = null;
    if (AUTOFILL_CONTACT_TYPES.includes(lower[i] ?? "")) {
      contactType = lower[i];
      i += 1;
    }
    const field = lower[i];
    if (!field || !KNOWN_AUTOFILL_FIELDS.includes(field)) return tokens[i] ?? value;
    if (contactType && !isAutofillContactField(field)) return contactType;
    i += 1;
    if (lower[i] === "webauthn") i += 1;
    return i === tokens.length ? null : tokens[i];
  }
  var KNOWN_TOOLTIP_POSITIONS = ["top", "bottom"];
  var KNOWN_OFFCANVAS_PLACEMENTS = ["left", "right", "top", "bottom"];
  var KNOWN_LIVE = ["polite", "assertive", "off"];
  var KNOWN_ARIA_RELEVANT = ["text", "additions", "removals", "all", "additions removals", "additions text", "removals additions", "removals text", "text additions", "text removals"];
  var KNOWN_HEADING_LEVELS = ["h1", "h2", "h3", "h4"];
  var KNOWN_TEXT_ELEMENTS = ["p", "span"];
  var KNOWN_MEASURES = ["narrow", "base", "wide", "none"];
  var KNOWN_TEXT_TONES = ["primary", "secondary", "muted", "inverse"];
  var KNOWN_TEXT_ALIGNS = ["start", "center", "end"];
  var KNOWN_MEDIA_ASPECTS = ["16/9", "4/3", "1/1", "21/9", "auto"];
  var KNOWN_SECTION_SURFACES = ["primary", "secondary", "subtle", "inverse"];
  var KNOWN_SECTION_SPACINGS = ["none", "sm", "md", "lg"];
  var KNOWN_SPLIT_RATIOS = ["50-50", "40-60", "60-40", "45-55"];
  var KNOWN_SPLIT_ALIGNS = ["start", "center", "end", "stretch"];
  var KNOWN_SPLIT_GAPS = ["1", "2", "3", "4", "6", "8", "12"];
  var KNOWN_STACK_DIRECTIONS = ["vertical", "horizontal"];
  var KNOWN_STACK_JUSTIFIES = ["start", "center", "end", "between", "around"];
  var INTERACTIVE_COMPONENTS = /* @__PURE__ */ new Set([
    "accordion",
    "bottom-nav",
    "button",
    "calendar",
    "checkbox",
    "combobox",
    "command-palette",
    "date-picker",
    "dropdown-menu",
    "input",
    "modal",
    "offcanvas",
    "pagination",
    "radio",
    "rating",
    "select",
    "sheet",
    "slider",
    "switch",
    "tabs",
    "textarea",
    "theme-switcher",
    "toggle-group",
    "token-select",
    "tree"
  ]);
  var KNOWN_SEMANTIC_ELEMENTS = ["div", "section", "main", "article", "aside", "nav", "header", "footer", "form"];
  var LANG_PATTERN = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
  var NODE_KEYS = ["component", "componentId", "props", "layout", "tokenRefs", "children", "slots", "text"];
  var REQUEST_KEYS = ["$schema", "id", "name", "title", "description", "layout", "tokenRefs", "root"];
  var REQUEST_STRING_KEYS = ["$schema", "id", "name", "title", "description"];
  var LAYOUT_ENUMS = {
    direction: ["vertical", "horizontal"],
    align: ["start", "center", "end", "stretch"],
    justify: ["start", "center", "end", "space-between"]
  };
  var LAYOUT_TOKEN_KEYS = ["gapToken", "paddingToken", "backgroundToken", "radiusToken"];
  function figmaAutoLayoutAlignment(layout) {
    const justify = layout?.justify;
    const align = layout?.align;
    return {
      primaryAxisAlignItems: justify === "center" ? "CENTER" : justify === "end" ? "MAX" : justify === "space-between" ? "SPACE_BETWEEN" : "MIN",
      counterAxisAlignItems: align === "center" ? "CENTER" : align === "end" ? "MAX" : "MIN",
      stretchChildren: align === "stretch"
    };
  }
  function figmaLayoutTokenBindings(layout) {
    if (!layout) return [];
    const bindings = [];
    if (layout.gapToken) {
      bindings.push({ prop: "gapToken", tokenId: layout.gapToken, fields: ["itemSpacing"], resolvedType: "FLOAT" });
    }
    if (layout.paddingToken) {
      bindings.push({
        prop: "paddingToken",
        tokenId: layout.paddingToken,
        fields: ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"],
        resolvedType: "FLOAT"
      });
    }
    if (layout.backgroundToken) {
      bindings.push({ prop: "backgroundToken", tokenId: layout.backgroundToken, fields: ["fills"], resolvedType: "COLOR" });
    }
    if (layout.radiusToken) {
      bindings.push({
        prop: "radiusToken",
        tokenId: layout.radiusToken,
        fields: ["cornerRadius", "topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"],
        resolvedType: "FLOAT"
      });
    }
    return bindings;
  }
  var MAX_DEPTH = 12;
  var MAX_NODES = 200;
  var RAW_VALUE_PATTERNS = [
    { pattern: /#[0-9a-fA-F]{3,8}\b/, label: "hex color" },
    { pattern: /\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\s*\(/i, label: "raw color function" },
    { pattern: /^-?\d+(?:\.\d+)?(?:px|rem|em|pt|vh|vw|%)$/i, label: "raw length" },
    { pattern: /\[[^\]]*(?:#|\d+(?:px|rem|em))[^\]]*\]/, label: "arbitrary-value class" }
  ];
  var STYLE_PROP = /(color|background|fill|stroke|spacing|gap|padding|margin|radius|font|width|height|size|shadow|border)/i;
  function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }
  function rawValueLabel(value) {
    for (const { pattern, label } of RAW_VALUE_PATTERNS) {
      if (pattern.test(value.trim())) return label;
    }
    return null;
  }
  function validateCompositionRequest(request, manifestInput, options) {
    const errors = [];
    const mappings = [];
    const usedComponentCounts = /* @__PURE__ */ new Map();
    const usedTokens = /* @__PURE__ */ new Set();
    const seenNodeIds = /* @__PURE__ */ new Map();
    const seenFormNames = /* @__PURE__ */ new Map();
    const formElementIds = /* @__PURE__ */ new Set();
    const formActionButtons = [];
    const formPropControls = [];
    let nodeCount = 0;
    const manifestResult = validateAtomManifest(manifestInput, options);
    if (!manifestResult.ok || !manifestResult.manifest) {
      for (const message of manifestResult.errors) {
        errors.push({ path: "manifest", code: "invalid-manifest", message });
      }
      return {
        plan: null,
        report: {
          ok: false,
          errors,
          mappings,
          usedComponents: [],
          usedTokens: [],
          nodeCount: 0,
          manifestContentHash: null
        }
      };
    }
    const manifest = manifestResult.manifest;
    const byId = new Map(manifest.components.map((c) => [c.id, c]));
    const knownTokens = new Set(manifest.tokens?.ids ?? []);
    const resolveComponent = (raw, path) => {
      if (typeof raw !== "string" || !raw) {
        errors.push({ path, code: "missing-component", message: 'node is missing a "component" id' });
        return null;
      }
      const exact = byId.get(raw);
      if (exact) return exact;
      const mapped = manifest.components.find(
        (c) => c.id.toLowerCase() === raw.toLowerCase() || c.figma?.componentSetName === raw || figmaComponentSetName(c) === raw || c.name === raw
      );
      const aliasId = mapped ? null : resolveComponentAlias(raw, byId.keys());
      const resolved = mapped ?? (aliasId ? byId.get(aliasId) : void 0);
      if (resolved) {
        mappings.push({
          path,
          code: "component-name-mapped",
          message: `component "${raw}" mapped to registered id "${resolved.id}"`
        });
        return resolved;
      }
      errors.push({
        path,
        code: "unknown-component",
        message: `unknown component "${raw}"; only registered manifest components may be used`,
        suggestion: didYouMean(raw, manifest.components.map((c) => c.id)) ?? `registered ids include: ${manifest.components.slice(0, 8).map((c) => c.id).join(", ")}, \u2026`
      });
      return null;
    };
    const resolveToken = (raw, path) => {
      if (typeof raw !== "string" || !raw) {
        errors.push({
          path,
          code: "malformed-token-ref",
          message: `malformed token reference ${JSON.stringify(raw)} (expected a CSS variable id like "--atom-space-4")`
        });
        return null;
      }
      let ref = raw.trim();
      if (!knownTokens.has(ref)) {
        const alias = resolveTokenAlias(ref, knownTokens);
        if (alias) {
          mappings.push({ path, code: "token-ref-mapped", message: `token ref "${raw}" mapped to "${alias}"` });
          ref = alias;
        }
      }
      if (!ref.startsWith("--")) {
        const label = rawValueLabel(ref);
        const ambiguous = label ? [] : tokenSuffixCandidates(ref, knownTokens);
        errors.push({
          path,
          code: label ? "raw-value" : "malformed-token-ref",
          message: label ? `raw ${label} "${raw}" is not allowed; reference a registered token instead` : `malformed token reference "${raw}" (expected a CSS variable id like "--atom-space-4")`,
          suggestion: ambiguous.length ? `"${raw}" is ambiguous; use one of: ${ambiguous.join(", ")}` : void 0
        });
        return null;
      }
      if (!knownTokens.has(ref)) {
        errors.push({ path, code: "unknown-token", message: `references unknown token "${ref}"`, suggestion: didYouMean(ref, knownTokens) });
        return null;
      }
      usedTokens.add(ref);
      return ref;
    };
    const validateVarTokenProp = (key, value, keyPath, slotType) => {
      const ref = value.match(/^var\((--[a-z0-9-]+)\)$/i)?.[1];
      if (!ref || !ref.startsWith("--atom-")) return true;
      if (!knownTokens.has(ref)) {
        errors.push({
          path: keyPath,
          code: "unknown-token",
          message: `prop "${key}" references unknown token "${ref}"`,
          suggestion: didYouMean(ref, knownTokens)
        });
        return false;
      }
      const mismatch = propTokenTypeMismatch(key, ref, slotType);
      if (mismatch) {
        errors.push({ path: keyPath, code: "prop-token-type-mismatch", message: mismatch });
        return false;
      }
      usedTokens.add(ref);
      return true;
    };
    const resolveEnum = (value, known, path, label, componentId) => {
      if (typeof value !== "string") {
        errors.push({ path, code: `invalid-${label}`, message: `${label} must be a string` });
        return null;
      }
      if (!known || known.length === 0) return value;
      if (known.includes(value)) return value;
      const mapped = known.find((k) => k.toLowerCase() === value.toLowerCase());
      if (mapped) {
        mappings.push({
          path,
          code: `${label}-mapped`,
          message: `${label} "${value}" mapped to registered value "${mapped}"`
        });
        return mapped;
      }
      errors.push({
        path,
        code: `unknown-${label}`,
        message: `${componentId} uses unknown ${label} "${value}" (known: ${known.join(", ")})`,
        suggestion: didYouMean(value, known)
      });
      return null;
    };
    const validateLayout = (layout, path) => {
      if (layout === void 0) return void 0;
      if (!isRecord(layout)) {
        errors.push({ path, code: "invalid-layout", message: "layout must be an object" });
        return void 0;
      }
      const out = {};
      for (const [key, value] of Object.entries(layout)) {
        const keyPath = `${path}.${key}`;
        if (LAYOUT_TOKEN_KEYS.includes(key)) {
          const ref = resolveToken(value, keyPath);
          const mismatch = ref ? layoutTokenTypeMismatch(key, ref) : null;
          if (mismatch) {
            errors.push({ path: keyPath, code: "layout-token-type-mismatch", message: mismatch });
          } else if (ref) out[key] = ref;
        } else if (key.endsWith("Token")) {
          errors.push({
            path: keyPath,
            code: "unknown-layout-key",
            message: `unknown layout token key "${key}"; generated screens can only carry ${LAYOUT_TOKEN_KEYS.join("/")}, so "${key}" would be silently dropped`,
            suggestion: didYouMean(key, LAYOUT_TOKEN_KEYS) ?? `remove "${key}"`
          });
        } else if (key in LAYOUT_ENUMS) {
          const resolved = resolveEnum(value, LAYOUT_ENUMS[key], keyPath, key, "layout");
          if (resolved) out[key] = resolved;
        } else {
          const label = typeof value === "string" ? rawValueLabel(value) : null;
          errors.push({
            path: keyPath,
            code: label || typeof value === "number" ? "raw-value" : "unknown-layout-key",
            message: label || typeof value === "number" ? `raw layout value ${JSON.stringify(value)} is not allowed; use a token reference (e.g. "gapToken": "--atom-space-4")` : `unknown layout key "${key}"; use direction/align/justify or ${LAYOUT_TOKEN_KEYS.join("/")}`,
            suggestion: LAYOUT_TOKEN_KEYS.includes(`${key}Token`) ? `"${key}Token": "--atom-space-4"` : `remove "${key}"`
          });
        }
      }
      return Object.keys(out).length > 0 ? out : void 0;
    };
    const validateProps = (props, component, path, hasChildNodes = false) => {
      const checkRequired = (input) => {
        for (const required of component.requiredProps ?? []) {
          if (component.nonScalarProps?.[required]) continue;
          const satisfied = input[required] !== void 0 || required === "children" && hasChildNodes;
          if (!satisfied) {
            errors.push({
              path: `${path}.${required}`,
              code: "missing-required-prop",
              message: `${component.id} requires prop "${required}" (its source signature declares it without a default); generated code without it does not compile`,
              suggestion: `"${required}": "..."`
            });
          }
        }
      };
      if (props === void 0) {
        checkRequired({});
        return void 0;
      }
      if (!isRecord(props)) {
        errors.push({ path, code: "invalid-props", message: "props must be an object" });
        return void 0;
      }
      checkRequired(props);
      const allowed = new Set(
        component.exactProps || component.partialProps ? component.props ?? [] : [...component.props ?? [], ...COMMON_PROPS]
      );
      const out = {};
      for (const [key, value] of Object.entries(props)) {
        const keyPath = `${path}.${key}`;
        if (key.startsWith("data-") && !component.exactProps) {
          if (!/^data-[a-z][a-z0-9-]*$/.test(key) || key === "data-atom-component") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `"${key}" is not a usable data attribute name (lowercase data-*; data-atom-component is reserved)`,
              suggestion: '"data-testid": "save-button"'
            });
          } else if (typeof value === "string" ? !value : typeof value !== "number" && typeof value !== "boolean") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a non-empty string, number or boolean`,
              suggestion: `"${key}": "value"`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (!allowed.has(key)) {
          errors.push({
            path: keyPath,
            code: "unknown-prop",
            message: `${component.id} uses unknown prop "${key}" (registered: ${[...allowed].join(", ")})`,
            suggestion: didYouMean(key, allowed)
          });
          continue;
        }
        if (key === "className") {
          errors.push({
            path: keyPath,
            code: "off-system-styling",
            message: "className styling is off-system in a composition plan; use variant/type/status props and tokenRefs"
          });
          continue;
        }
        if (value !== null && typeof value === "object") {
          errors.push({ path: keyPath, code: "invalid-prop-value", message: `prop "${key}" must be a string, number or boolean` });
          continue;
        }
        if (PLAN_TOKEN_REF_TEXT_PROPS.has(key) && typeof value === "string" && ATOM_TOKEN_REF_VALUE.test(value)) {
          errors.push({
            path: keyPath,
            code: "invalid-prop-value",
            message: `prop "${key}" is plain text and would render the token reference "${value.trim()}" literally; write the text itself, or put token references in tokenRefs / layout *Token fields`,
            suggestion: `"${key}": "..."`
          });
          continue;
        }
        const nonScalarKind = component.nonScalarProps?.[key];
        if (nonScalarKind) {
          errors.push({
            path: keyPath,
            code: "invalid-prop-value",
            message: `prop "${key}" is ${nonScalarKind === "array" ? "an array" : nonScalarKind === "callback" ? "a callback" : nonScalarKind === "node" ? "a rendered element" : "an object"} in ${component.id}'s source signature, so no plan scalar can satisfy it; generated code with ${JSON.stringify(value)} does not compile`,
            suggestion: `remove "${key}" \u2014 generated code fills a placeholder to wire in code`
          });
          continue;
        }
        const declaredOptions = component.propOptions?.[key];
        if (Array.isArray(declaredOptions) && declaredOptions.length > 0) {
          if (!declaredOptions.includes(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be one of ${declaredOptions.map((o) => JSON.stringify(o)).join(", ")} (${component.id}'s source signature declares a literal union); generated code with ${JSON.stringify(value)} does not compile`,
              suggestion: `"${key}": ${JSON.stringify(declaredOptions[0])}`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        const declaredType = component.propTypes?.[key];
        const declaredTypes = Array.isArray(declaredType) ? declaredType : declaredType ? [declaredType] : [];
        if (declaredTypes.length > 0 && declaredTypes.every((t) => t === "string" || t === "number" || t === "boolean")) {
          if (!declaredTypes.includes(typeof value) || typeof value === "number" && !Number.isFinite(value)) {
            const first = declaredTypes[0];
            const example = first === "number" ? "1" : first === "boolean" ? "false" : '"..."';
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a ${declaredTypes.join(" or ")} (${component.id}'s source signature declares ${key}: ${declaredTypes.join(" | ")}); generated code with ${JSON.stringify(value)} does not compile`,
              suggestion: `"${key}": ${example}`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "variant") {
          const resolved = resolveEnum(value, component.variants, keyPath, "variant", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "variable") {
          if (!componentSupportsVariable(component)) {
            errors.push({
              path: keyPath,
              code: "unknown-variable",
              message: `${component.id} has no variable prop; use "variant" for its design axis instead of it being silently dropped`,
              suggestion: typeof value === "string" ? `"variant": ${JSON.stringify(value)}` : void 0
            });
            continue;
          }
          const resolved = resolveEnum(value, component.variants, keyPath, "variant", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "componentType" || key === "type") {
          if (!componentSupportsComponentType(component) || typeof value === "string" && GENERIC_COMPONENT_TYPES.has(value)) {
            errors.push({
              path: keyPath,
              code: "unknown-type",
              message: `${component.id} has no usable componentType; remove "${key}" instead of it being silently dropped`
            });
            continue;
          }
          const resolved = resolveEnum(value, component.types, keyPath, "type", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "status") {
          if (!component.statuses || component.statuses.length === 0) {
            errors.push({
              path: keyPath,
              code: "unknown-status",
              message: `${component.id} has no status prop; remove "status" instead of it being silently dropped`
            });
            continue;
          }
          const resolved = resolveEnum(value, component.statuses, keyPath, "status", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "size") {
          const sizes = componentPlanSizes(component);
          if (!sizes) {
            errors.push({
              path: keyPath,
              code: "unknown-size",
              message: `${component.id} has no size prop; remove "size" instead of it being silently dropped`
            });
            continue;
          }
          const resolved = resolveEnum(value, sizes, keyPath, "size", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "options" || key === "items") {
          const example = key !== "items" ? component.id === "token-select" ? "--atom-color-primary:Primary, --atom-space-4:Space 4" : PLAN_OPTIONS_EXAMPLE : component.id === "breadcrumb" ? "\uD648:/, \uC124\uC815:/settings, \uD504\uB85C\uD544" : component.id === "accordion" ? "\uC81C\uBAA9:\uB0B4\uC6A9, \uC81C\uBAA92:\uB0B4\uC6A92" : component.id === "bottom-nav" ? "home:\uD648:/, search:\uAC80\uC0C9:/search" : component.id === "dropdown-menu" ? "profile:\uD504\uB85C\uD544:/profile, logout:\uB85C\uADF8\uC544\uC6C3" : component.id === "stepper" ? "cart:\uC7A5\uBC14\uAD6C\uB2C8:/cart, pay:\uACB0\uC81C:/pay, done:\uC644\uB8CC" : "home:\uD648, search:\uAC80\uC0C9";
          const parsed = parsePlanOptions(value, key, example, {
            allowHref: component.id === "bottom-nav" || component.id === "dropdown-menu" || component.id === "stepper" || component.id === "command-palette",
            allowBadge: component.id === "bottom-nav"
          });
          if (parsed.error) {
            errors.push({ path: keyPath, code: `invalid-${key}`, message: parsed.error, suggestion: `"${key}": "${example}"` });
          } else if (component.id === "breadcrumb" && parsed.options?.some((o) => o.label !== o.value && planHrefSchemeError(o.label, "href"))) {
            const bad = parsed.options.find((o) => o.label !== o.value && planHrefSchemeError(o.label, "href"));
            errors.push({
              path: keyPath,
              code: `invalid-${key}`,
              message: planHrefSchemeError(bad.label, `breadcrumb entry "${bad.value}:${bad.label}"`),
              suggestion: `"${key}": "${example}"`
            });
          } else if (component.id === "token-select" && parsed.options?.some((o) => o.value.startsWith("--atom-") && !knownTokens.has(o.value))) {
            const bad = parsed.options.find((o) => o.value.startsWith("--atom-") && !knownTokens.has(o.value));
            errors.push({
              path: keyPath,
              code: "unknown-token",
              message: `token-select option references unknown token "${bad.value}"`,
              suggestion: didYouMean(bad.value, knownTokens) ?? `"${key}": "${example}"`
            });
          } else if ((component.id === "breadcrumb" || component.id === "token-select") && parsed.options?.some((o) => o.disabled)) {
            errors.push({
              path: keyPath,
              code: `invalid-${key}`,
              message: `${component.id} ${key} cannot be disabled; remove the "disabled:" prefix`,
              suggestion: `"${key}": "${example}"`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "data" && (component.id === "chart" || component.id === "tree")) {
          const parsed = component.id === "chart" ? parsePlanChartData(value) : parsePlanTreeData(value);
          if (parsed.error) {
            const example = component.id === "chart" ? "1\uC6D4:120, 2\uC6D4:180" : "src > lib, README";
            errors.push({ path: keyPath, code: "invalid-data", message: parsed.error, suggestion: `"data": "${example}"` });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "columns" && component.id === "footer") {
          const parsed = parsePlanFooterColumns(value);
          if (parsed.error) {
            errors.push({ path: keyPath, code: "invalid-prop-value", message: parsed.error, suggestion: `"columns": "${PLAN_FOOTER_COLUMNS_EXAMPLE}"` });
          } else {
            out[key] = value;
          }
          continue;
        }
        if ((key === "brand" || key === "description" || key === "copyright") && component.id === "footer") {
          if (typeof value !== "string" || !value.trim()) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a non-empty string`,
              suggestion: key === "brand" ? '"brand": "AtomSystem"' : key === "copyright" ? '"copyright": "\xA9 2026 AtomSystem"' : '"description": "\uD1A0\uD070\uC5D0\uC11C \uCEF4\uD3EC\uB10C\uD2B8\uAE4C\uC9C0"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if ((key === "columns" || key === "rows") && component.id === "table") {
          out[key] = value;
          continue;
        }
        if ((key === "striped" || key === "hoverable") && component.id === "table" || key === "circle" && component.id === "skeleton" || key === "readOnly" || key === "required" || key === "disabled" || key === "autoFocus" || key === "loading" || key === "hidden" || key === "inert" || key === "aria-hidden" || key === "aria-atomic" || (key === "aria-expanded" || key === "aria-pressed") && component.id === "button" || key === "closeOnBackdrop" || key === "closeOnEscape" || key === "showCloseButton" || (key === "interactive" && component.id === "card" || (key === "gutters" || key === "center") && component.id === "container" || key === "fluid" && component.id === "nav" || (key === "sticky" || key === "bordered") && component.id === "navbar" || key === "wrap" && component.id === "stack" || key === "bordered" && (component.id === "media" || component.id === "section") || key === "collapsed" && component.id === "sidebar" || key === "isIconOnly" && component.id === "button" || (key === "showGrid" || key === "showPoints" || key === "showLabels" || key === "showTooltip") && component.id === "chart" || (key === "showColorSwatch" || key === "showVarId" || key === "showValueBadge") && component.id === "token-select" || key === "showModeBadge" && component.id === "theme-switcher" || (key === "clearable" && (component.id === "input" || component.id === "select" || component.id === "combobox" || component.id === "date-picker" || component.id === "rating" || component.id === "toggle-group" || component.id === "textarea" || component.id === "token-select" || component.id === "calendar") || key === "passwordToggle" && component.id === "input") || key === "autoResize" && component.id === "textarea") || key === "defaultChecked" && (component.id === "switch" || component.id === "checkbox") || key === "indeterminate" && (component.id === "progress" || component.id === "checkbox") || key === "removable" && component.id === "badge" || key === "showValue" && (component.id === "progress" || component.id === "slider")) {
          if (typeof value !== "boolean") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be true or false`,
              suggestion: `"${key}": true`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "tabIndex") {
          if (value !== -1 && value !== 0) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "tabIndex" must be -1 or 0',
              suggestion: '"tabIndex": 0'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "download" && (component.id === "button" || component.id === "card" || component.id === "badge" || component.id === "avatar")) {
          if (typeof value !== "boolean" && (typeof value !== "string" || !value.trim())) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "download" must be true or a filename',
              suggestion: '"download": "report.pdf"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "value" && component.id === "button") {
          if (typeof value !== "string" || !value) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "value" must be the string submitted with "name"',
              suggestion: '"name": "action", "value": "draft"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "form") {
          if (typeof value !== "string" || !value) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "form" must be the id of the owning form',
              suggestion: '"form": "order-form"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "aria-controls" && component.id === "button") {
          if (typeof value !== "string" || !value.trim()) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "aria-controls" must be the id of the controlled panel',
              suggestion: '"aria-controls": "filter-panel"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "aria-haspopup" && component.id === "button") {
          if (!["true", "false", "menu", "listbox", "tree", "grid", "dialog"].includes(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "aria-haspopup" must be menu, listbox, tree, grid, dialog, true, or false',
              suggestion: '"aria-haspopup": "dialog"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "aria-current" && ["button", "badge", "card", "avatar"].includes(component.id)) {
          if (typeof value !== "boolean" && !["page", "step", "location", "date", "time"].includes(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "aria-current" must be page, step, location, date, time, true, or false',
              suggestion: '"aria-current": "page"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "lang") {
          if (typeof value !== "string" || !LANG_PATTERN.test(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "lang" must be a BCP 47 language tag like "ja" or "ja-JP"',
              suggestion: '"lang": "ja"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "autoComplete") {
          const bad = typeof value === "string" ? autofillTokenError(value) : String(value);
          if (bad !== null) {
            const near = nearestName(bad, KNOWN_AUTOFILL_FIELDS);
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "autoComplete" ("${String(value)}") is not a known autofill token; browsers ignore it and the declared autofill never happens`,
              suggestion: `"autoComplete": "${near ?? "email"}"`
            });
          } else {
            out[key] = value.split(/\s+/).filter(Boolean).join(" ");
          }
          continue;
        }
        if (key === "chartType" || key === "presence" || key === "mode" || key === "locale" || key === "dir" || key === "inputMode" || key === "enterKeyHint" || key === "autoCapitalize" || key === "autoCorrect" || key === "position" && component.id === "tooltip" || key === "placement" && component.id === "offcanvas" || key === "live" && (component.id === "alert" || component.id === "toast") || key === "aria-live" || key === "aria-relevant" || key === "orientation" && (component.id === "separator" || component.id === "nav") || key === "as" && (component.id === "container" || component.id === "layout" || component.id === "heading" || component.id === "text" || component.id === "eyebrow") || key === "measure" && (component.id === "heading" || component.id === "text" || component.id === "eyebrow") || key === "tone" && (component.id === "heading" || component.id === "text" || component.id === "eyebrow") || key === "align" && (component.id === "heading" || component.id === "text" || component.id === "eyebrow") || key === "aspect" && component.id === "media" || key === "surface" && component.id === "section" || key === "spacing" && component.id === "section" || key === "ratio" && component.id === "split" || key === "gap" && (component.id === "split" || component.id === "grid" || component.id === "stack") || key === "align" && (component.id === "split" || component.id === "stack") || key === "direction" && component.id === "stack" || key === "justify" && component.id === "stack") {
          const known = key === "chartType" ? KNOWN_CHART_TYPES : key === "presence" ? KNOWN_PRESENCES : key === "locale" ? KNOWN_LOCALES : key === "dir" ? KNOWN_DIRS : key === "inputMode" ? KNOWN_INPUT_MODES : key === "enterKeyHint" ? KNOWN_ENTER_KEY_HINTS : key === "autoCapitalize" ? KNOWN_AUTO_CAPITALIZE : key === "autoCorrect" ? KNOWN_AUTO_CORRECT : key === "position" ? KNOWN_TOOLTIP_POSITIONS : key === "placement" ? KNOWN_OFFCANVAS_PLACEMENTS : key === "live" || key === "aria-live" ? KNOWN_LIVE : key === "aria-relevant" ? KNOWN_ARIA_RELEVANT : key === "orientation" ? KNOWN_ORIENTATIONS : key === "measure" ? KNOWN_MEASURES : key === "tone" ? KNOWN_TEXT_TONES : key === "align" ? component.id === "split" || component.id === "stack" ? KNOWN_SPLIT_ALIGNS : KNOWN_TEXT_ALIGNS : key === "aspect" ? KNOWN_MEDIA_ASPECTS : key === "surface" ? KNOWN_SECTION_SURFACES : key === "spacing" ? KNOWN_SECTION_SPACINGS : key === "ratio" ? KNOWN_SPLIT_RATIOS : key === "direction" ? KNOWN_STACK_DIRECTIONS : key === "justify" ? KNOWN_STACK_JUSTIFIES : key === "gap" ? KNOWN_SPLIT_GAPS : key === "as" ? component.id === "heading" ? KNOWN_HEADING_LEVELS : component.id === "text" || component.id === "eyebrow" ? KNOWN_TEXT_ELEMENTS : KNOWN_SEMANTIC_ELEMENTS : KNOWN_ACCORDION_MODES;
          const resolved = resolveEnum(value, known, keyPath, key, component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "defaultValue" && component.id === "date-picker" || key === "selected" && component.id === "calendar" || (key === "min" || key === "max") && (component.id === "calendar" || component.id === "date-picker")) {
          if (!isPlanDateString(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a real calendar date like "2026-12-25"`,
              suggestion: `"${key}": "2026-12-25"`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "disabledDates" && component.id === "calendar") {
          const dates = typeof value === "string" ? value.split(",").map((d) => d.trim()).filter(Boolean) : [];
          if (dates.length === 0 || dates.some((d) => !isPlanDateString(d))) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "disabledDates" must be real calendar dates like "2026-12-13,2026-12-14"',
              suggestion: '"disabledDates": "2026-12-13,2026-12-14"'
            });
          } else {
            out[key] = [...new Set(dates)].join(",");
          }
          continue;
        }
        if (key === "openIds" && component.id === "accordion") {
          const ids = typeof value === "string" ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
          if (ids.length === 0 || ids.some((id) => !/^item-\d+$/.test(id))) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "openIds" must name generated item ids like "item-1,item-2"',
              suggestion: '"openIds": "item-1"'
            });
          } else {
            out[key] = [...new Set(ids)].join(",");
          }
          continue;
        }
        if (key === "defaultExpandedIds" && component.id === "tree") {
          const ids = typeof value === "string" ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
          if (ids.length === 0) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "defaultExpandedIds" must name tree node ids like "src,docs"',
              suggestion: '"defaultExpandedIds": "src"'
            });
          } else {
            out[key] = [...new Set(ids)].join(",");
          }
          continue;
        }
        if (key === "persistKey" && component.id === "theme-switcher") {
          if (value !== false && (typeof value !== "string" || !value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "persistKey" must be a non-empty storage key or false',
              suggestion: '"persistKey": false'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if ((key === "defaultThemeId" || key === "label") && component.id === "theme-switcher") {
          if (typeof value !== "string" || !value) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a non-empty string`,
              suggestion: key === "label" ? '"label": "\uD14C\uB9C8"' : '"defaultThemeId": "midnight"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "separator" && component.id === "breadcrumb") {
          if (typeof value !== "string" || !value) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "separator" must be a non-empty divider string',
              suggestion: '"separator": "\u203A"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if ((key === "strokeColor" || key === "fillColor" || key === "gridColor") && component.id === "chart") {
          if (typeof value !== "string" || !/^var\(--[a-z0-9-]+\)$/i.test(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a token variable like "var(--atom-color-primary)"`,
              suggestion: `"${key}": "var(--atom-color-primary)"`
            });
          } else if (validateVarTokenProp(key, value, keyPath, "color")) {
            out[key] = value;
          }
          continue;
        }
        if ((key === "width" || key === "collapsedWidth") && component.id === "sidebar") {
          const length = typeof value === "string" ? value.match(/^(\d+(?:\.\d+)?)(px|rem|em|%|vw|ch)$/) : null;
          const isVar = typeof value === "string" && /^var\(--[a-z0-9-]+\)$/i.test(value);
          if ((!length || Number(length[1]) <= 0) && !isVar) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a CSS length like "20rem" or a token variable like "var(--atom-container-sm)"`,
              suggestion: `"${key}": "${key === "width" ? "20rem" : "4.5rem"}"`
            });
          } else if (isVar && !validateVarTokenProp(key, value, keyPath, "length")) {
          } else if (key === "collapsedWidth" && length && typeof props.width === "string") {
            const expanded = props.width.match(/^(\d+(?:\.\d+)?)(px|rem|em|%|vw|ch)$/);
            if (expanded && expanded[2] === length[2] && Number(length[1]) >= Number(expanded[1])) {
              errors.push({
                path: keyPath,
                code: "invalid-prop-value",
                message: 'prop "collapsedWidth" must be narrower than "width"',
                suggestion: '"collapsedWidth": "4.5rem"'
              });
            } else {
              out[key] = value;
            }
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "spellCheck") {
          if (typeof value !== "boolean") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "spellCheck" must be true or false',
              suggestion: '"spellCheck": false'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "accept" && component.id === "input") {
          const token = /^(\.[A-Za-z0-9]+|[A-Za-z0-9!#$&^_.+-]+\/(\*|[A-Za-z0-9!#$&^_.+-]+))$/;
          const valid = typeof value === "string" && value.split(",").every((t) => token.test(t.trim()));
          if (!valid) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "accept" must be a comma list of extensions or MIME types',
              suggestion: '"accept": ".json,application/json"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "multiple" && component.id === "input") {
          if (typeof value !== "boolean") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "multiple" must be true or false',
              suggestion: '"multiple": true'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "pattern" && component.id === "input") {
          let valid = typeof value === "string" && value.length > 0;
          if (valid) {
            try {
              new RegExp(value, "v");
            } catch {
              valid = false;
            }
          }
          if (!valid) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "pattern" must be a valid regular expression',
              suggestion: '"pattern": "[0-9]{6}"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "cols" && component.id === "grid") {
          if (typeof value !== "number" || ![1, 2, 3, 4, 6, 12].includes(value)) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "cols" must be one of 1, 2, 3, 4, 6, 12',
              suggestion: '"cols": 3'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "totalPages" || key === "currentPage" || key === "current" || key === "value" || key === "defaultValue" && (component.id === "slider" || component.id === "rating") || (key === "height" || key === "width") && (component.id === "chart" || component.id === "skeleton") || key === "max" && ["progress", "slider", "rating", "input"].includes(component.id) || key === "min" && (component.id === "slider" || component.id === "input") || key === "step" && (component.id === "slider" || component.id === "input") || (key === "rows" || key === "maxRows") && component.id === "textarea" || (key === "maxLength" || key === "minLength") && (component.id === "textarea" || component.id === "input") || key === "duration" && component.id === "toast") {
          const min = key === "current" || key === "value" || key === "defaultValue" || key === "duration" ? 0 : 1;
          const integer = key !== "value" && key !== "max" && key !== "min" && key !== "step" && key !== "duration" && !(key === "defaultValue" && component.id === "slider");
          const anyNumber = key === "min" || key === "max" && component.id === "input";
          const invalid = typeof value !== "number" || !Number.isFinite(value) || (anyNumber ? false : key === "step" ? value <= 0 : value < min) || integer && !Number.isInteger(value);
          if (invalid) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: anyNumber ? `prop "${key}" must be a number` : key === "step" ? `prop "${key}" must be a number > 0` : `prop "${key}" must be a ${integer ? "whole " : ""}number >= ${min}`,
              suggestion: `"${key}": ${key === "defaultValue" ? 3 : key === "value" ? 70 : key === "max" ? 100 : key === "height" || key === "width" ? 240 : key === "maxLength" ? 200 : key === "duration" ? 4e3 : key === "minLength" ? 6 : key === "rows" ? 5 : key === "maxRows" ? 8 : key === "min" ? 0 : key === "step" ? 1 : 3}`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "defaultValue") {
          if (typeof value !== "string") {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: 'prop "defaultValue" must be a string',
              suggestion: '"defaultValue": "\uD64D\uAE38\uB3D9"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "inputType") {
          const resolved = resolveEnum(value, KNOWN_INPUT_TYPES, keyPath, "inputType", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "buttonType") {
          const resolved = resolveEnum(value, KNOWN_BUTTON_TYPES, keyPath, "buttonType", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if (key === "target") {
          const resolved = resolveEnum(value, KNOWN_LINK_TARGETS, keyPath, "target", component.id);
          if (resolved !== null) out[key] = resolved;
          continue;
        }
        if ((key === "src" || key === "alt" || key === "caption") && component.id === "media") {
          if (typeof value !== "string" || key !== "alt" && !value.trim()) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: key === "alt" ? 'prop "alt" must be the image alternative text ("" for decorative)' : `prop "${key}" must be a non-empty string`,
              suggestion: key === "src" ? '"src": "/shots/dashboard.png"' : key === "alt" ? '"alt": "\uB300\uC2DC\uBCF4\uB4DC \uD654\uBA74"' : '"caption": "\uC2E4\uC2DC\uAC04 \uB300\uC2DC\uBCF4\uB4DC"'
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (key === "aria-details" || key === "aria-errormessage" || key === "aria-roledescription" || key === "aria-keyshortcuts") {
          if (typeof value !== "string" || !value.trim()) {
            errors.push({
              path: keyPath,
              code: "invalid-prop-value",
              message: `prop "${key}" must be a non-empty string`,
              suggestion: key === "aria-keyshortcuts" ? '"aria-keyshortcuts": "Alt+K"' : `"${key}": "details-1"`
            });
          } else {
            out[key] = value;
          }
          continue;
        }
        if (PLAN_TEXT_PROPS.has(key) && typeof value !== "string") {
          errors.push({
            path: keyPath,
            code: "invalid-prop-value",
            message: `prop "${key}" must be a string`,
            suggestion: typeof value === "number" || typeof value === "boolean" ? `"${key}": "${String(value)}"` : `"${key}": "..."`
          });
          continue;
        }
        if (typeof value === "string") {
          if (value.startsWith("--") && !PLAN_TOKEN_REF_TEXT_PROPS.has(key)) {
            const ref = resolveToken(value, keyPath);
            if (ref) out[key] = ref;
            continue;
          }
          const label = key !== "children" && STYLE_PROP.test(key) ? rawValueLabel(value) : null;
          if (label) {
            errors.push({
              path: keyPath,
              code: "raw-value",
              message: `raw ${label} "${value}" is not allowed; reference a registered token instead`
            });
            continue;
          }
        }
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
          out[key] = value;
        }
      }
      if (component.id === "calendar" || component.id === "date-picker") {
        const { selected, min, max, disabledDates } = out;
        const defaultValue = component.id === "date-picker" ? out.defaultValue : void 0;
        if (min && max && min > max) {
          errors.push({
            path: `${path}.max`,
            code: "invalid-prop-value",
            message: `prop "max" (${max}) is before "min" (${min})`,
            suggestion: `"min": "${max}", "max": "${min}"`
          });
        }
        if (selected && (min && selected < min || max && selected > max)) {
          errors.push({
            path: `${path}.selected`,
            code: "invalid-prop-value",
            message: `prop "selected" (${selected}) is outside the min/max range`,
            suggestion: '"selected": "2026-12-25"'
          });
        }
        if (defaultValue && (min && defaultValue < min || max && defaultValue > max)) {
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: `prop "defaultValue" (${defaultValue}) is outside the min/max range`,
            suggestion: '"defaultValue": "2026-12-25"'
          });
        }
        if (selected && disabledDates?.split(",").includes(selected)) {
          errors.push({
            path: `${path}.selected`,
            code: "invalid-prop-value",
            message: `prop "selected" (${selected}) is listed in "disabledDates"`,
            suggestion: '"selected": "2026-12-25"'
          });
        }
      }
      if (component.id === "separator" && out.label !== void 0 && out.orientation === "vertical") {
        errors.push({
          path: `${path}.label`,
          code: "invalid-prop-value",
          message: 'prop "label" only renders on a horizontal separator',
          suggestion: '"orientation": "horizontal"'
        });
      }
      if (component.id === "media") {
        if (out.src !== void 0 && out.alt === void 0) {
          errors.push({
            path: `${path}.alt`,
            code: "invalid-prop-value",
            message: 'prop "alt" is required with "src" (use "" for a decorative image)',
            suggestion: '"alt": "\uB300\uC2DC\uBCF4\uB4DC \uD654\uBA74"'
          });
        }
        if (out.src !== void 0 && hasChildNodes) {
          errors.push({
            path: `${path}.src`,
            code: "invalid-prop-value",
            message: 'prop "src" replaces media child nodes; use one or the other',
            suggestion: 'remove "src" to render the child nodes in the frame'
          });
        }
        for (const key of ["alt", "caption"]) {
          if (out.src === void 0 && out[key] !== void 0 && !(key === "caption" && hasChildNodes)) {
            errors.push({
              path: `${path}.${key}`,
              code: "invalid-prop-value",
              message: `prop "${key}" needs "src" to describe`,
              suggestion: '"src": "/shots/dashboard.png"'
            });
          }
        }
      }
      if (component.id === "table" && (out.columns !== void 0 || out.rows !== void 0)) {
        const parsed = parsePlanTable(out.columns, out.rows);
        if (parsed.error) {
          errors.push({
            path: `${path}.${parsed.prop}`,
            code: "invalid-prop-value",
            message: parsed.error,
            suggestion: parsed.prop === "columns" ? `"columns": "${PLAN_TABLE_COLUMNS_EXAMPLE}"` : `"rows": "${PLAN_TABLE_ROWS_EXAMPLE}"`
          });
          delete out[parsed.prop];
        }
      }
      if (component.id === "tabs" && typeof out.children === "string" && out.children.trim()) {
        const parsed = parsePlanTabLabels(out.children);
        if (parsed.error) {
          errors.push({
            path: `${path}.children`,
            code: "invalid-prop-value",
            message: parsed.error,
            suggestion: `"children": "${PLAN_TABS_EXAMPLE}"`
          });
        } else if (typeof out.defaultValue === "string") {
          const tab = parsed.tabs?.find((t) => t.label === out.defaultValue);
          if (!tab || tab.disabled) {
            errors.push({
              path: `${path}.defaultValue`,
              code: "invalid-prop-value",
              message: `prop "defaultValue" (${out.defaultValue}) does not name an enabled tab label`,
              suggestion: `"defaultValue": "${parsed.tabs?.find((t) => !t.disabled)?.label ?? "\uC804\uCCB4"}"`
            });
          }
        }
      } else if (component.id === "tabs" && out.defaultValue !== void 0) {
        errors.push({
          path: `${path}.defaultValue`,
          code: "invalid-prop-value",
          message: 'prop "defaultValue" needs tab labels in "children" to name',
          suggestion: `"children": "${PLAN_TABS_EXAMPLE}"`
        });
      }
      if (component.id === "tree" && typeof out.defaultExpandedIds === "string") {
        const parsed = parsePlanTreeData(out.data);
        const expandable = /* @__PURE__ */ new Set();
        const walk = (nodes) => {
          for (const node of nodes ?? []) {
            if (node.children?.length) {
              expandable.add(node.id);
              walk(node.children);
            }
          }
        };
        walk(parsed.nodes);
        const unknown = out.defaultExpandedIds.split(",").filter((id) => !expandable.has(id));
        if (unknown.length > 0) {
          errors.push({
            path: `${path}.defaultExpandedIds`,
            code: "invalid-prop-value",
            message: `prop "defaultExpandedIds" names node(s) with nothing to expand: ${unknown.join(", ")}`,
            suggestion: `"defaultExpandedIds": "${[...expandable][0] ?? "src"}"`
          });
        }
      }
      if (component.id === "tree" && typeof out.selectedId === "string") {
        const parsed = parsePlanTreeData(out.data);
        const byId2 = /* @__PURE__ */ new Map();
        const walk = (nodes) => {
          for (const node of nodes ?? []) {
            byId2.set(node.id, Boolean(node.disabled));
            walk(node.children ?? null);
          }
        };
        walk(parsed.nodes);
        const disabled = byId2.get(out.selectedId);
        if (disabled === void 0 || disabled) {
          const firstEnabled = [...byId2].find(
            ([id, d]) => !d && id.split("/").pop() === out.selectedId
          )?.[0] ?? [...byId2].find(([, d]) => !d)?.[0];
          errors.push({
            path: `${path}.selectedId`,
            code: "invalid-prop-value",
            message: disabled ? `prop "selectedId" ("${out.selectedId}") names a disabled tree node` : `prop "selectedId" ("${out.selectedId}") is not a node id in "data" (ids are paths like "src/lib")`,
            suggestion: `"selectedId": "${firstEnabled ?? "src"}"`
          });
        }
      }
      if (component.id === "bottom-nav" && typeof out.active === "string") {
        const parsed = typeof out.items === "string" ? parsePlanOptions(out.items, "items", void 0, { allowHref: true, allowBadge: true }) : null;
        const match = parsed?.options?.find((o) => o.value === out.active);
        if (!match || match.disabled) {
          errors.push({
            path: `${path}.active`,
            code: "invalid-prop-value",
            message: match ? `prop "active" ("${out.active}") names a disabled bottom-nav item` : `prop "active" ("${out.active}") is not one of the "items" ids`,
            suggestion: `"active": "${parsed?.options?.find((o) => !o.disabled)?.value ?? "home"}"`
          });
        }
      }
      if (component.id === "accordion" && typeof out.openIds === "string") {
        const parsed = typeof out.items === "string" ? parsePlanOptions(out.items, "items") : null;
        const options2 = parsed?.options ?? [];
        const count = options2.length;
        const ids = out.openIds.split(",").filter(Boolean);
        const unknown = ids.filter((id) => {
          const n = Number(id.slice("item-".length));
          return id !== `item-${n}` || n < 1 || n > count;
        });
        const disabledIds = ids.filter((id) => {
          const n = Number(id.slice("item-".length));
          return id === `item-${n}` && options2[n - 1]?.disabled;
        });
        const firstEnabled = options2.findIndex((o) => !o.disabled);
        if (count === 0 || unknown.length > 0 || disabledIds.length > 0) {
          errors.push({
            path: `${path}.openIds`,
            code: "invalid-prop-value",
            message: count === 0 ? 'prop "openIds" needs accordion "items" to name' : unknown.length > 0 ? `prop "openIds" names item(s) that do not exist among the ${count} accordion items (ids are "item-1".."item-${count}"): ${unknown.join(", ")}` : `prop "openIds" names disabled accordion item(s): ${disabledIds.join(", ")}`,
            suggestion: count === 0 ? '"items": "\uC81C\uBAA9:\uB0B4\uC6A9, \uC81C\uBAA92:\uB0B4\uC6A92", "openIds": "item-1"' : `"openIds": "item-${firstEnabled >= 0 ? firstEnabled + 1 : 1}"`
          });
        } else if (out.mode !== "multiple" && ids.length > 1) {
          errors.push({
            path: `${path}.openIds`,
            code: "invalid-prop-value",
            message: `prop "openIds" names ${ids.length} items but accordion mode is "single" (only the first opens)`,
            suggestion: '"mode": "multiple"'
          });
        }
      }
      const num = (key) => typeof out[key] === "number" ? out[key] : void 0;
      if (component.id === "pagination") {
        const totalPages = num("totalPages") ?? 5;
        const currentPage = num("currentPage");
        if (currentPage !== void 0 && currentPage > totalPages) {
          errors.push({
            path: `${path}.currentPage`,
            code: "invalid-prop-value",
            message: `prop "currentPage" (${currentPage}) is beyond "totalPages" (${totalPages})`,
            suggestion: `"currentPage": ${totalPages}`
          });
        }
        if (out.pageHrefTemplate !== void 0 && (typeof out.pageHrefTemplate !== "string" || !out.pageHrefTemplate.includes("{page}"))) {
          errors.push({
            path: `${path}.pageHrefTemplate`,
            code: "invalid-prop-value",
            message: 'prop "pageHrefTemplate" must contain the "{page}" placeholder',
            suggestion: '"pageHrefTemplate": "/posts?page={page}"'
          });
        }
        if (typeof out.pageHrefTemplate === "string") {
          const schemeError = planHrefSchemeError(out.pageHrefTemplate, 'prop "pageHrefTemplate"');
          if (schemeError) {
            errors.push({
              path: `${path}.pageHrefTemplate`,
              code: "invalid-prop-value",
              message: schemeError,
              suggestion: '"pageHrefTemplate": "/posts?page={page}"'
            });
          }
        }
      }
      if (component.id === "progress") {
        const max = num("max") ?? 100;
        const value = num("value");
        if (value !== void 0 && value > max) {
          errors.push({
            path: `${path}.value`,
            code: "invalid-prop-value",
            message: `prop "value" (${value}) is beyond "max" (${max})`,
            suggestion: `"value": ${max}`
          });
        }
      }
      if (component.id === "token-select" && typeof out.defaultValue === "string" && typeof props.options !== "string" && out.defaultValue.startsWith("--atom-") && !knownTokens.has(out.defaultValue)) {
        errors.push({
          path: `${path}.defaultValue`,
          code: "unknown-token",
          message: `prop "defaultValue" references unknown token "${out.defaultValue}"`,
          suggestion: didYouMean(out.defaultValue, knownTokens)
        });
      }
      if (component.id === "slider") {
        const min = num("min") ?? 0;
        const max = num("max") ?? 100;
        if (min >= max) {
          errors.push({
            path: `${path}.min`,
            code: "invalid-prop-value",
            message: `prop "min" (${min}) must be below "max" (${max})`,
            suggestion: `"min": ${max - 1}, "max": ${max}`
          });
        }
      }
      if (component.id === "input" || component.id === "textarea") {
        const minLength = num("minLength");
        const maxLength = num("maxLength");
        if (minLength !== void 0 && maxLength !== void 0 && minLength > maxLength) {
          errors.push({
            path: `${path}.minLength`,
            code: "invalid-prop-value",
            message: `prop "minLength" (${minLength}) is beyond "maxLength" (${maxLength})`,
            suggestion: `"minLength": ${maxLength}`
          });
        }
      }
      if (component.id === "textarea") {
        const rows = num("rows") ?? 2;
        const maxRows = num("maxRows");
        if (maxRows !== void 0 && maxRows < rows) {
          errors.push({
            path: `${path}.maxRows`,
            code: "invalid-prop-value",
            message: `prop "maxRows" (${maxRows}) is below the "rows" floor (${rows})`,
            suggestion: `"maxRows": ${rows}`
          });
        }
        if (maxRows !== void 0 && out.autoResize === false) {
          errors.push({
            path: `${path}.autoResize`,
            code: "invalid-prop-value",
            message: 'prop "autoResize" cannot be false when "maxRows" is set (maxRows implies auto-resize)',
            suggestion: '"autoResize": true'
          });
        }
      }
      if (typeof out.href === "string") {
        const schemeError = planHrefSchemeError(out.href, 'prop "href"');
        if (schemeError) {
          errors.push({
            path: `${path}.href`,
            code: "invalid-prop-value",
            message: schemeError,
            suggestion: '"href": "/guide"'
          });
        }
      }
      if (component.id === "button" || component.id === "card" || component.id === "badge" || component.id === "avatar") {
        if (out.href !== void 0) {
          if (out.buttonType !== void 0 && out.buttonType !== "button") {
            errors.push({
              path: `${path}.buttonType`,
              code: "invalid-prop-value",
              message: 'prop "buttonType" cannot combine with "href"; a link button does not submit a form',
              suggestion: '"href": "/guide"'
            });
          }
          for (const key of ["name", "value", "form"]) {
            if (out[key] !== void 0) {
              errors.push({
                path: `${path}.${key}`,
                code: "invalid-prop-value",
                message: `prop "${key}" cannot combine with "href"; a link button does not submit a form`,
                suggestion: '"href": "/guide"'
              });
            }
          }
        } else {
          if (out.value !== void 0 && out.name === void 0) {
            errors.push({
              path: `${path}.value`,
              code: "invalid-prop-value",
              message: 'prop "value" requires "name"; only the name=value pair is submitted',
              suggestion: '"name": "action", "value": "draft"'
            });
          }
          for (const key of ["target", "rel", "download"]) {
            if (out[key] !== void 0) {
              errors.push({
                path: `${path}.${key}`,
                code: "invalid-prop-value",
                message: `prop "${key}" requires "href"`,
                suggestion: '"href": "/guide", "target": "_blank"'
              });
            }
          }
        }
      }
      if (component.id === "badge" && out.removeLabel !== void 0 && out.removable !== true) {
        errors.push({
          path: `${path}.removeLabel`,
          code: "invalid-prop-value",
          message: 'prop "removeLabel" requires "removable": true',
          suggestion: '"removable": true, "removeLabel": "React \uC81C\uAC70"'
        });
      }
      if (component.id === "input") {
        const min = num("min");
        const max = num("max");
        if (min !== void 0 && max !== void 0 && min > max) {
          errors.push({
            path: `${path}.min`,
            code: "invalid-prop-value",
            message: `prop "min" (${min}) is beyond "max" (${max})`,
            suggestion: `"min": ${max}, "max": ${max}`
          });
        }
      }
      if (component.id === "input") {
        const isFile = out.inputType === "file";
        for (const key of ["accept", "multiple"]) {
          if (out[key] !== void 0 && !isFile) {
            errors.push({
              path: `${path}.${key}`,
              code: "invalid-prop-value",
              message: `prop "${key}" requires "inputType": "file"`,
              suggestion: '"inputType": "file"'
            });
          }
        }
        if (out.passwordToggle === true && out.inputType !== "password") {
          errors.push({
            path: `${path}.passwordToggle`,
            code: "invalid-prop-value",
            message: 'prop "passwordToggle" requires "inputType": "password"',
            suggestion: '"inputType": "password", "passwordToggle": true'
          });
        }
        const CLEARABLE_INPUT_TYPES = ["text", "search", "email", "url", "tel", "password", "number"];
        if (out.clearable === true && component.id === "input" && !CLEARABLE_INPUT_TYPES.includes(out.inputType ?? "text")) {
          errors.push({
            path: `${path}.clearable`,
            code: "invalid-prop-value",
            message: `prop "clearable" does not apply to a "${String(out.inputType)}" input`,
            suggestion: '"inputType": "search", "clearable": true'
          });
        }
        if (isFile && out.defaultValue !== void 0) {
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: 'a file input cannot preset "defaultValue"; the user picks the file',
            suggestion: '"inputType": "file", "accept": ".json"'
          });
        }
        const inputType = out.inputType ?? "text";
        const TEXT_CONSTRAINT_TYPES = ["text", "search", "url", "tel", "email", "password"];
        for (const key of ["pattern", "minLength", "maxLength"]) {
          if (out[key] !== void 0 && !TEXT_CONSTRAINT_TYPES.includes(inputType)) {
            errors.push({
              path: `${path}.${key}`,
              code: "invalid-prop-value",
              message: `prop "${key}" does not apply to a "${inputType}" input; browsers ignore it and the declared constraint never happens`,
              suggestion: inputType === "number" ? '"inputType": "number", "min": 1, "max": 4' : `"inputType": "text", "${key}": ${key === "pattern" ? '"[0-9]{6}"' : "6"}`
            });
          }
        }
        for (const key of ["min", "max"]) {
          if (out[key] !== void 0 && inputType !== "number") {
            errors.push({
              path: `${path}.${key}`,
              code: "invalid-prop-value",
              message: `prop "${key}" does not apply to a "${inputType}" input; browsers ignore it and the declared bound never happens`,
              suggestion: inputType === "date" ? 'use "date-picker" with "min"/"max" date strings for a bounded date' : '"inputType": "number", "min": 1, "max": 4'
            });
          }
        }
        const STEP_TYPES = ["number", "date", "month", "week", "time", "datetime-local"];
        if (out.step !== void 0 && !STEP_TYPES.includes(inputType)) {
          errors.push({
            path: `${path}.step`,
            code: "invalid-prop-value",
            message: `prop "step" does not apply to a "${inputType}" input; browsers ignore it and the declared step never happens`,
            suggestion: '"inputType": "number", "step": 1'
          });
        }
      }
      if (["select", "radio", "toggle-group", "token-select", "combobox"].includes(component.id) && typeof out.defaultValue === "string" && typeof out.options === "string" && !(component.id === "combobox" && out.defaultValue === "")) {
        const parsed = parsePlanOptions(out.options, "options");
        const match = parsed.options?.find((o) => o.value === out.defaultValue);
        if (!match || match.disabled) {
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: match ? `prop "defaultValue" ("${out.defaultValue}") names a disabled option` : `prop "defaultValue" ("${out.defaultValue}") is not one of the "options" values`,
            suggestion: `"defaultValue": "${parsed.options?.find((o) => !o.disabled)?.value ?? ""}"`
          });
        }
      }
      if (component.id === "slider") {
        const min = num("min") ?? 0;
        const max = num("max") ?? 100;
        const step = num("step") ?? 1;
        const defaultValue = num("defaultValue");
        if (defaultValue !== void 0 && (defaultValue < min || defaultValue > max)) {
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: `prop "defaultValue" (${defaultValue}) is outside the min/max range (${min}-${max})`,
            suggestion: `"defaultValue": ${Math.min(Math.max(defaultValue, min), max)}`
          });
        } else if (defaultValue !== void 0 && step > 0 && Math.abs((defaultValue - min) / step - Math.round((defaultValue - min) / step)) > 1e-9) {
          const snapped = min + Math.min(
            Math.round((defaultValue - min) / step),
            Math.floor((max - min) / step)
          ) * step;
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: `prop "defaultValue" (${defaultValue}) is not on the "step" (${step}) grid from ${min}; the range input would snap it to ${snapped}`,
            suggestion: `"defaultValue": ${snapped}`
          });
        }
      }
      if (component.id === "rating") {
        const max = num("max") ?? 5;
        const defaultValue = num("defaultValue");
        if (defaultValue !== void 0 && defaultValue > max) {
          errors.push({
            path: `${path}.defaultValue`,
            code: "invalid-prop-value",
            message: `prop "defaultValue" (${defaultValue}) is beyond "max" (${max})`,
            suggestion: `"defaultValue": ${max}`
          });
        }
      }
      if ((component.id === "input" || component.id === "textarea") && typeof out.defaultValue === "string" && out.defaultValue !== "") {
        const value = out.defaultValue;
        const fail = (message, suggestion) => errors.push({
          path: `${path}.defaultValue`,
          code: "invalid-prop-value",
          message,
          suggestion
        });
        const minLength = num("minLength");
        const maxLength = num("maxLength");
        if (maxLength !== void 0 && value.length > maxLength) {
          fail(
            `prop "defaultValue" is ${value.length} characters, beyond "maxLength" (${maxLength})`,
            `"maxLength": ${value.length}`
          );
        } else if (minLength !== void 0 && value.length < minLength) {
          fail(
            `prop "defaultValue" is ${value.length} characters, below "minLength" (${minLength})`,
            `"minLength": ${value.length}`
          );
        }
        if (component.id === "input") {
          const inputType = out.inputType ?? "text";
          if (typeof out.pattern === "string") {
            let regex = null;
            try {
              regex = new RegExp(`^(?:${out.pattern})$`, "v");
            } catch {
              try {
                regex = new RegExp(`^(?:${out.pattern})$`, "u");
              } catch {
                regex = null;
              }
            }
            if (!regex) {
              errors.push({
                path: `${path}.pattern`,
                code: "invalid-prop-value",
                message: `prop "pattern" ("${out.pattern}") is not a valid regular expression; browsers ignore it`,
                suggestion: '"pattern": "[0-9]{3}-[0-9]{4}"'
              });
            } else if (!regex.test(value)) {
              fail(
                `prop "defaultValue" ("${value}") does not match "pattern" ("${out.pattern}")`,
                '"defaultValue": "010-1234"'
              );
            }
          }
          if (inputType === "number") {
            const numeric = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()) ? Number(value) : NaN;
            const min = num("min");
            const max = num("max");
            const step = num("step");
            if (!Number.isFinite(numeric)) {
              fail(
                `prop "defaultValue" ("${value}") is not a number for inputType "number"`,
                '"defaultValue": "2"'
              );
            } else if (min !== void 0 && numeric < min || max !== void 0 && numeric > max) {
              fail(
                `prop "defaultValue" (${numeric}) is outside the min/max range (${min ?? "-\u221E"}-${max ?? "\u221E"})`,
                `"defaultValue": "${Math.min(Math.max(numeric, min ?? numeric), max ?? numeric)}"`
              );
            } else if (step !== void 0 && Math.abs((numeric - (min ?? 0)) / step - Math.round((numeric - (min ?? 0)) / step)) > 1e-9) {
              fail(
                `prop "defaultValue" (${numeric}) is not on the "step" (${step}) grid from ${min ?? 0}`,
                `"defaultValue": "${(min ?? 0) + Math.round((numeric - (min ?? 0)) / step) * step}"`
              );
            }
          } else if (inputType === "email" && !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(value)) {
            fail(
              `prop "defaultValue" ("${value}") is not an email address for inputType "email"`,
              '"defaultValue": "a@example.com"'
            );
          } else if (inputType === "url") {
            const ok = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?:\/\/[^\s/?#]+[^\s]*|[^\s/][^\s]*)$/.test(value);
            if (!ok) {
              fail(
                `prop "defaultValue" ("${value}") is not an absolute URL for inputType "url"`,
                '"defaultValue": "https://example.com"'
              );
            }
          } else if (inputType === "date" && !isPlanDateString(value)) {
            fail(
              `prop "defaultValue" ("${value}") is not a real calendar date for inputType "date"`,
              '"defaultValue": "2026-12-25"'
            );
          } else if (inputType === "time" && !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(value)) {
            fail(
              `prop "defaultValue" ("${value}") is not a clock time for inputType "time"`,
              '"defaultValue": "10:00"'
            );
          } else if (inputType === "datetime-local") {
            const [date, time] = value.split("T");
            if (!isPlanDateString(date ?? "") || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(time ?? "")) {
              fail(
                `prop "defaultValue" ("${value}") is not a date-time for inputType "datetime-local"`,
                '"defaultValue": "2026-12-25T10:00"'
              );
            }
          } else if (inputType === "month" && !/^\d{4,}-(?:0[1-9]|1[0-2])$/.test(value)) {
            fail(
              `prop "defaultValue" ("${value}") is not a month for inputType "month"`,
              '"defaultValue": "2026-12"'
            );
          } else if (inputType === "week") {
            const match = /^(\d{4,})-W(\d{2})$/.exec(value);
            const weeksInYear = (year) => {
              const jan1 = new Date(Date.UTC(year, 0, 1)).getUTCDay();
              const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
              return jan1 === 4 || leap && jan1 === 3 ? 53 : 52;
            };
            if (!match || Number(match[2]) < 1 || Number(match[2]) > weeksInYear(Number(match[1]))) {
              fail(
                `prop "defaultValue" ("${value}") is not a week for inputType "week"`,
                '"defaultValue": "2026-W52"'
              );
            }
          }
        }
      }
      if (component.id === "stepper") {
        const current = num("current");
        const items = typeof out.items === "string" ? parsePlanOptions(out.items, "items", void 0, { allowHref: true }).options : null;
        const steps = items ? items.length : typeof out.children === "string" ? splitPlanSlashLabels(out.children).length : 0;
        if (current !== void 0 && steps > 0 && current > steps) {
          errors.push({
            path: `${path}.current`,
            code: "invalid-prop-value",
            message: `prop "current" (${current}) is beyond the ${steps} steps in "${items ? "items" : "children"}"`,
            suggestion: `"current": ${steps}`
          });
        }
      }
      for (const [alias, canonical, code] of [
        ["type", "componentType", "conflicting-type"],
        ["variable", "variant", "conflicting-variant"]
      ]) {
        if (out[alias] === void 0 || out[canonical] === void 0) continue;
        if (out[alias] !== out[canonical]) {
          errors.push({
            path: `${path}.${alias}`,
            code,
            message: `"${alias}" (${JSON.stringify(out[alias])}) and "${canonical}" (${JSON.stringify(out[canonical])}) name different values for the same design axis; keep only "${canonical}"`,
            suggestion: `remove "${alias}"`
          });
        } else {
          delete out[alias];
          mappings.push({
            path: `${path}.${alias}`,
            code: "axis-alias",
            message: `"${alias}" duplicates "${canonical}" (${JSON.stringify(out[canonical])}); normalized to "${canonical}" only`
          });
        }
      }
      return Object.keys(out).length > 0 ? out : void 0;
    };
    const visit = (node, path, depth, ancestorBlockedBy = null, ancestorFormPath = null, ancestorLinkPath = null) => {
      nodeCount++;
      if (nodeCount > MAX_NODES) {
        if (nodeCount === MAX_NODES + 1) {
          errors.push({ path, code: "plan-too-large", message: `plan exceeds ${MAX_NODES} nodes` });
        }
        return null;
      }
      if (depth > MAX_DEPTH) {
        errors.push({ path, code: "plan-too-deep", message: `plan nesting exceeds ${MAX_DEPTH} levels` });
        return null;
      }
      if (!isRecord(node)) {
        errors.push({ path, code: "invalid-node", message: 'node must be an object with a "component" id' });
        return null;
      }
      for (const key of Object.keys(node)) {
        if (!NODE_KEYS.includes(key)) {
          errors.push({
            path: `${path}.${key}`,
            code: "unknown-node-key",
            message: `unknown node key "${key}"; a plan node is component/props/layout/tokenRefs/children/slots only (no freeform style or layers)`
          });
        }
      }
      const component = resolveComponent(node.component ?? node.componentId, path);
      if (!component) return null;
      if (node.component !== void 0 && node.componentId !== void 0) {
        const alias = resolveComponent(node.componentId, `${path}.componentId`);
        if (alias && alias.id !== component.id) {
          errors.push({
            path: `${path}.componentId`,
            code: "conflicting-component-id",
            message: `"component" is "${component.id}" but "componentId" names "${alias.id}"; keep only one`,
            suggestion: `remove "componentId", or set "component": "${alias.id}"`
          });
        }
      }
      if (node.text !== void 0 && typeof node.text !== "string") {
        errors.push({
          path: `${path}.text`,
          code: "invalid-text",
          message: 'node "text" must be a string (it maps to props.children)',
          suggestion: '"text": "\uB77C\uBCA8"'
        });
      } else if (typeof node.text === "string" && isRecord(node.props) && node.props.children !== void 0) {
        errors.push({
          path: `${path}.text`,
          code: "conflicting-text",
          message: 'node "text" and props.children both set the label; keep only one',
          suggestion: 'remove "text", or remove props.children'
        });
      }
      usedComponentCounts.set(component.id, (usedComponentCounts.get(component.id) ?? 0) + 1);
      const propsInput = isRecord(node.props) ? { ...node.props } : node.props;
      if (typeof node.text === "string" && isRecord(propsInput ?? {})) {
        const merged = { ...propsInput };
        if (merged.children === void 0) {
          merged.children = node.text;
          mappings.push({ path, code: "text-mapped", message: 'node "text" mapped to props.children' });
        }
        return finishNode(component, merged, node, path, depth, ancestorBlockedBy, ancestorFormPath, ancestorLinkPath);
      }
      return finishNode(component, propsInput, node, path, depth, ancestorBlockedBy, ancestorFormPath, ancestorLinkPath);
    };
    const finishNode = (component, propsInput, node, path, depth, ancestorBlockedBy, ancestorFormPath, ancestorLinkPath) => {
      const out = { component: component.id };
      const props = validateProps(
        propsInput,
        component,
        `${path}.props`,
        Array.isArray(node.children) && node.children.length > 0 || isRecord(node.slots) && Object.values(node.slots).some((v) => Array.isArray(v) && v.length > 0)
      );
      if (props) out.props = props;
      if (props && typeof props.id === "string" && props.id) {
        const idPath = `${path}.props.id`;
        const firstUse = seenNodeIds.get(props.id);
        if (firstUse) {
          errors.push({
            path: idPath,
            code: "duplicate-id",
            message: `duplicate id "${props.id}"; already used at ${firstUse} \u2014 ids are anchor/label targets and must be unique in the plan`,
            suggestion: `rename one of them, e.g. "${props.id}-2"`
          });
        } else {
          seenNodeIds.set(props.id, idPath);
        }
        const derivedIds = [];
        if (typeof props.error === "string" || typeof props.helperText === "string") {
          derivedIds.push([`${props.id}-message`, "field message element"]);
        }
        if (component.id === "token-select" && typeof props.options === "string" && props.options) {
          derivedIds.push([`${props.id}-options`, "token datalist"]);
        }
        if (component.id === "checkbox" && typeof props.description === "string" && props.description) {
          derivedIds.push([`${props.id}-description`, "checkbox description element"]);
        }
        if (component.id === "checkbox" && typeof props.error === "string" && props.error) {
          derivedIds.push([`${props.id}-error`, "checkbox error element"]);
        }
        for (const [derivedId, what] of derivedIds) {
          const derivedFirstUse = seenNodeIds.get(derivedId);
          if (derivedFirstUse && derivedFirstUse !== idPath) {
            errors.push({
              path: idPath,
              code: "duplicate-id",
              message: `duplicate id "${derivedId}"; the ${what} for "${props.id}" claims it, but it is already used at ${derivedFirstUse}`,
              suggestion: `rename the node at ${derivedFirstUse}`
            });
          } else if (!derivedFirstUse) {
            seenNodeIds.set(derivedId, idPath);
          }
        }
      }
      const isFormElement = props?.as === "form" && (component.id === "container" || component.id === "layout");
      if (isFormElement && props && typeof props.id === "string" && props.id) {
        formElementIds.add(props.id);
      }
      if (props && typeof props.form === "string" && props.form && !(component.id === "button" && (props.buttonType === "submit" || props.buttonType === "reset"))) {
        formPropControls.push({ path, component: component.id, formProp: props.form });
      }
      if (component.id === "button" && props && (props.buttonType === "submit" || props.buttonType === "reset")) {
        formActionButtons.push({
          path,
          buttonType: props.buttonType,
          formProp: typeof props.form === "string" && props.form ? props.form : null,
          ancestorFormPath
        });
      }
      if (isFormElement && ancestorFormPath) {
        errors.push({
          path: `${path}.props.as`,
          code: "nested-form",
          message: `form at ${path} is nested inside the form at ${ancestorFormPath}; browsers drop the inner form element, so its fields would submit with the outer form`,
          suggestion: "keep one form wrapper, or move this form outside the outer one"
        });
      }
      const isLinkSurface = component.id === "card" && props !== void 0 && typeof props.href === "string" && props.href !== "" && props.disabled !== true;
      if (ancestorLinkPath) {
        const itemsHref = () => {
          if (typeof props?.items !== "string") return false;
          if (component.id === "breadcrumb") {
            const parsed2 = parsePlanOptions(props.items, "items");
            return parsed2.options?.some((o) => o.label !== o.value) ?? false;
          }
          const parsed = parsePlanOptions(props.items, "items", void 0, { allowHref: true });
          return parsed.options?.some((o) => o.href && !o.disabled) ?? false;
        };
        const interactive = INTERACTIVE_COMPONENTS.has(component.id) || (component.id === "avatar" || component.id === "badge" || component.id === "card") && typeof props?.href === "string" && props.href !== "" && props.disabled !== true || component.id === "badge" && props?.removable === true || (component.id === "alert" || component.id === "toast") && props?.showCloseButton === true || (component.id === "breadcrumb" || component.id === "stepper") && itemsHref();
        if (interactive) {
          errors.push({
            path,
            code: "nested-interactive",
            message: `${component.id} is interactive but sits inside the link card at ${ancestorLinkPath}; the generated screen nests it in an <a>, so clicking it navigates instead of acting`,
            suggestion: 'move it outside the link card, or drop the card "href" and link only the title'
          });
        }
      }
      if (props && typeof props.name === "string" && props.name && component.id !== "button" && !props.name.endsWith("[]")) {
        const namePath = `${path}.props.name`;
        const formKey = typeof props.form === "string" ? props.form : ancestorFormPath ?? "";
        const key = `${formKey}\0${props.name}`;
        const firstUse = seenFormNames.get(key);
        if (firstUse) {
          const checkboxGroup = component.id === "checkbox" && firstUse.component === "checkbox";
          if (!checkboxGroup) {
            errors.push({
              path: namePath,
              code: "duplicate-name",
              message: `duplicate name "${props.name}"; already used at ${firstUse.path} \u2014 two controls submitting under one name lose the second value (FormData.get returns the first only)`,
              suggestion: `rename one of them, e.g. "${props.name}-2" (a checkbox group or a "${props.name}[]" array name may share)`
            });
          }
        } else {
          seenFormNames.set(key, { path: namePath, component: component.id });
        }
      }
      const blockedBy = props?.hidden === true ? "hidden" : props?.inert === true ? "inert" : ancestorBlockedBy;
      if (props && props.required === true) {
        const satisfied = props.defaultChecked === true || typeof props.defaultValue === "string" && props.defaultValue !== "" || typeof props.defaultValue === "number" && props.defaultValue > 0 || typeof props.selected === "string" && props.selected !== "";
        if (props.disabled === true) {
          errors.push({
            path: `${path}.props.required`,
            code: "unfillable-required",
            message: `required ${component.id} is disabled; disabled controls skip required validation and native values are not submitted, so the form would submit without this required value`,
            suggestion: 'remove "required" or "disabled" (use "readOnly" for a prefilled value the user should not edit)'
          });
        } else if (["select", "combobox", "radio", "toggle-group"].includes(component.id) && props.options === void 0) {
          errors.push({
            path: `${path}.props.required`,
            code: "unfillable-required",
            message: `required ${component.id} is given no options; the generated control offers nothing to pick, so the user cannot fill it and submission stays blocked`,
            suggestion: 'add "options" (e.g. "10:10\uC2DC, 11:11\uC2DC") or remove "required"'
          });
        } else if (!satisfied) {
          let unfillable = blockedBy ?? (props.readOnly === true ? "readOnly" : null);
          if (!unfillable && typeof props.options === "string" && component.id !== "token-select") {
            const parsed = parsePlanOptions(props.options, "options");
            if (parsed.options && parsed.options.length > 0 && parsed.options.every((o) => o.disabled)) {
              unfillable = "disabled in every option";
            }
          }
          if (!unfillable && component.id === "calendar" && typeof props.min === "string" && typeof props.max === "string" && typeof props.disabledDates === "string") {
            const disabled = new Set(props.disabledDates.split(",").map((d) => d.trim()).filter(Boolean));
            const start = Date.parse(`${props.min}T00:00:00Z`);
            const end = Date.parse(`${props.max}T00:00:00Z`);
            const days = Math.round((end - start) / 864e5) + 1;
            if (days > 0 && days <= disabled.size) {
              let allDisabled = true;
              for (let i = 0; i < days; i += 1) {
                const day = new Date(start + i * 864e5).toISOString().slice(0, 10);
                if (!disabled.has(day)) {
                  allDisabled = false;
                  break;
                }
              }
              if (allDisabled) unfillable = "disabled on every date in its min/max range";
            }
          }
          if (unfillable) {
            errors.push({
              path: `${path}.props.required`,
              code: "unfillable-required",
              message: `required ${component.id} is ${unfillable} with no initial value; the user cannot fill it, so submission stays blocked (a hidden field cannot even show the validation message)`,
              suggestion: 'remove "required", drop the hidden/inert/readOnly/disabled state, or give it a satisfying defaultValue/defaultChecked'
            });
          }
        }
      }
      const layout = validateLayout(node.layout, `${path}.layout`);
      if (layout) out.layout = layout;
      if (node.tokenRefs !== void 0) {
        if (!Array.isArray(node.tokenRefs)) {
          errors.push({ path: `${path}.tokenRefs`, code: "invalid-token-refs", message: "tokenRefs must be an array of token ids" });
        } else {
          const refs = node.tokenRefs.map((ref, i) => resolveToken(ref, `${path}.tokenRefs[${i}]`)).filter((ref) => Boolean(ref));
          if (refs.length > 0) out.tokenRefs = [...new Set(refs)];
        }
      }
      const registeredSlots = component.slots;
      if (Array.isArray(node.children) && node.children.length > 0 && registeredSlots !== void 0 && !registeredSlots.includes("default")) {
        errors.push({
          path: `${path}.children`,
          code: "no-default-slot",
          message: `${component.id} has no default slot for child nodes (registered slots: ${registeredSlots.join(", ") || "none"})`,
          suggestion: "put text in props.children, or nest inside a container/card/modal"
        });
      }
      if (node.children !== void 0) {
        if (!Array.isArray(node.children)) {
          errors.push({ path: `${path}.children`, code: "invalid-children", message: "children must be an array of nodes" });
        } else {
          const children = node.children.map((child, i) => visit(child, `${path}.children[${i}]`, depth + 1, blockedBy, isFormElement ? path : ancestorFormPath, isLinkSurface ? path : ancestorLinkPath)).filter((child) => Boolean(child));
          if (children.length > 0) out.children = children;
        }
      }
      if (node.slots !== void 0) {
        if (!isRecord(node.slots)) {
          errors.push({ path: `${path}.slots`, code: "invalid-slots", message: "slots must map slot names to node arrays" });
        } else {
          const slots = {};
          for (const [slot, slotNodes] of Object.entries(node.slots)) {
            if (registeredSlots !== void 0 && !registeredSlots.includes(slot)) {
              errors.push({
                path: `${path}.slots.${slot}`,
                code: "unknown-slot",
                message: `${component.id} uses unknown slot "${slot}" (registered slots: ${registeredSlots.join(", ") || "none"})`,
                suggestion: didYouMean(slot, registeredSlots) ?? (registeredSlots.length ? `use slots.${registeredSlots[0]}` : "use props.children for text")
              });
              continue;
            }
            if (!Array.isArray(slotNodes)) {
              errors.push({ path: `${path}.slots.${slot}`, code: "invalid-slots", message: `slot "${slot}" must be an array of nodes` });
              continue;
            }
            const resolved = slotNodes.map((child, i) => visit(child, `${path}.slots.${slot}[${i}]`, depth + 1, blockedBy, isFormElement ? path : ancestorFormPath, isLinkSurface ? path : ancestorLinkPath)).filter((child) => Boolean(child));
            if (resolved.length > 0) slots[slot] = resolved;
          }
          if (Object.keys(slots).length > 0) out.slots = slots;
        }
      }
      return out;
    };
    if (!isRecord(request)) {
      errors.push({ path: "request", code: "invalid-request", message: "design request must be an object" });
    }
    const req = isRecord(request) ? request : {};
    const hasRoot = isRecord(req.root);
    const rootInput = hasRoot ? req.root : req;
    const root = errors.length === 0 ? visit(rootInput, "root", 0) : null;
    for (const control of formPropControls) {
      if (!formElementIds.has(control.formProp)) {
        errors.push({
          path: `${control.path}.props.form`,
          code: "unknown-form-owner",
          message: `${control.component} names form "${control.formProp}", but no container/layout with as="form" and that id exists in the plan; an explicit form attribute overrides nesting, so its value would be omitted from submission and required validation would not run`,
          suggestion: 'set its "form" prop to the id of an as="form" container/layout in the plan, or remove it to use the enclosing form'
        });
      }
    }
    for (const button of formActionButtons) {
      const owned = button.formProp ? formElementIds.has(button.formProp) : Boolean(button.ancestorFormPath);
      if (!owned) {
        errors.push({
          path: button.formProp ? `${button.path}.props.form` : `${button.path}.props.buttonType`,
          code: "orphan-submit-button",
          message: button.formProp ? `${button.buttonType} button names form "${button.formProp}", but no container/layout with as="form" and that id exists in the plan; the button would do nothing when clicked` : `${button.buttonType} button is not inside a form; the generated screen renders it outside any <form>, so clicking it does nothing and required validation never runs`,
          suggestion: `wrap the fields and this button in a container/layout with as="form", or set its "form" prop to that form's id`
        });
      }
    }
    const planLayout = hasRoot ? validateLayout(req.layout, "layout") : void 0;
    let planTokenRefs;
    if (hasRoot && req.tokenRefs !== void 0) {
      if (!Array.isArray(req.tokenRefs)) {
        errors.push({ path: "tokenRefs", code: "invalid-token-refs", message: "tokenRefs must be an array of token ids" });
      } else {
        const refs = req.tokenRefs.map((ref, i) => resolveToken(ref, `tokenRefs[${i}]`)).filter((ref) => Boolean(ref));
        if (refs.length > 0) planTokenRefs = [...new Set(refs)];
      }
    }
    if (hasRoot) {
      for (const key of Object.keys(req)) {
        if (!REQUEST_KEYS.includes(key)) {
          errors.push({
            path: key,
            code: "unknown-request-key",
            message: `unknown request key "${key}"; a plan request is ${REQUEST_KEYS.join("/")} only`,
            suggestion: didYouMean(key, REQUEST_KEYS) ?? 'remove it, or move node data under "root"'
          });
        }
      }
      for (const key of REQUEST_STRING_KEYS) {
        const value = req[key];
        if (value !== void 0 && (typeof value !== "string" || !value.trim())) {
          errors.push({
            path: key,
            code: `invalid-${key}`,
            message: `"${key}" must be a non-empty string`,
            suggestion: `"${key}": "..."`
          });
        }
      }
      if (typeof req.title === "string" && req.title.trim()) {
        if (req.name !== void 0) {
          errors.push({
            path: "title",
            code: "invalid-title",
            message: '"title" and "name" both set the plan name; keep only "name"',
            suggestion: 'remove "title"'
          });
        } else {
          mappings.push({ path: "title", code: "title-mapped", message: 'request "title" mapped to plan name' });
        }
      }
    }
    const report = {
      ok: errors.length === 0 && Boolean(root),
      errors,
      mappings,
      usedComponents: [...usedComponentCounts.entries()].map(([id, count]) => ({ id, count })).sort((a, b) => a.id < b.id ? -1 : 1),
      usedTokens: [...usedTokens].sort(),
      nodeCount,
      manifestContentHash: manifest.contentHash
    };
    if (!report.ok || !root) return { plan: null, report };
    const plan = {
      id: typeof req.id === "string" && req.id ? req.id : "composition",
      name: typeof req.name === "string" && req.name ? req.name : typeof req.title === "string" && req.title.trim() ? req.title : "Composition",
      root
    };
    if (typeof req.description === "string" && req.description) plan.description = req.description;
    if (planLayout) plan.layout = planLayout;
    if (planTokenRefs) plan.tokenRefs = planTokenRefs;
    return { plan, report };
  }
  function parseCompositionPlanJson(rawText) {
    const text = rawText instanceof Uint8Array ? decodeAuthoredText(rawText) : rawText;
    if (typeof text !== "string" || !text.trim()) {
      return {
        request: null,
        error: {
          path: "request",
          code: "empty-plan",
          message: "composition plan JSON\uC774 \uBE44\uC5B4 \uC788\uC2B5\uB2C8\uB2E4",
          suggestion: "\uC608\uC2DC \uBD88\uB7EC\uC624\uAE30\uB97C \uB20C\uB7EC \uD615\uC2DD\uC744 \uD655\uC778\uD558\uC138\uC694"
        }
      };
    }
    let parsed;
    try {
      parsed = JSON.parse(stripUtf8Bom(text));
    } catch (e) {
      return {
        request: null,
        error: {
          path: "request",
          code: "invalid-json",
          message: `JSON \uD30C\uC2F1 \uC2E4\uD328: ${e instanceof Error ? e.message : String(e)}`,
          suggestion: "\uC27C\uD45C\uC640 \uB530\uC634\uD45C, \uC911\uAD04\uD638 \uC9DD\uC744 \uD655\uC778\uD558\uC138\uC694"
        }
      };
    }
    const duplicateKeys = findDuplicateJsonKeys(text);
    if (duplicateKeys.length > 0) {
      const first = duplicateKeys[0];
      return {
        request: null,
        error: {
          path: first.path,
          code: "duplicate-json-key",
          message: `\uC911\uBCF5\uB41C JSON \uD0A4 "${first.key}" (${first.path}) \u2014 \uB4A4 \uAC12\uC774 \uC55E \uAC12\uC744 \uC870\uC6A9\uD788 \uB36E\uC5B4\uC501\uB2C8\uB2E4`,
          suggestion: "\uAC19\uC740 \uD0A4\uB97C \uD558\uB098\uB85C \uD569\uCE5C \uB4A4 \uB2E4\uC2DC \uAC80\uC99D\uD558\uC138\uC694"
        }
      };
    }
    if (!isRecord(parsed)) {
      return {
        request: null,
        error: {
          path: "request",
          code: "invalid-request",
          message: "composition plan\uC740 \uAC1D\uCCB4(JSON object)\uC5EC\uC57C \uD569\uB2C8\uB2E4",
          suggestion: '{ "id": "...", "name": "...", "root": { "component": "container", ... } } \uD615\uD0DC\uB97C \uC0AC\uC6A9\uD558\uC138\uC694'
        }
      };
    }
    return { request: parsed, error: null };
  }
  function compositionCanAssemble(report, assembly) {
    if (!report.ok) {
      return { canAssemble: false, reason: `\uAC80\uC99D \uC624\uB958 ${report.errors.length}\uAC74\uC744 \uBA3C\uC800 \uACE0\uCCD0\uC8FC\uC138\uC694` };
    }
    if (!assembly) {
      return { canAssemble: false, reason: "\uBA3C\uC800 \uAC80\uC99D\uD558\uAE30\uB97C \uC2E4\uD589\uD574\uC8FC\uC138\uC694" };
    }
    if (!assembly.ready) {
      return {
        canAssemble: false,
        reason: `\uBA3C\uC800 \uB3D9\uAE30\uD654\uD574\uC57C \uD560 \uCEF4\uD3EC\uB10C\uD2B8: ${assembly.missingComponentIds.join(", ")}`
      };
    }
    return { canAssemble: true, reason: "\uC870\uB9BD\uD560 \uC218 \uC788\uC5B4\uC694" };
  }
  function formatCompositionReportLines(report, assembly, warnings) {
    const lines = [];
    lines.push(
      report.ok ? `\u2705 \uAC80\uC99D \uD1B5\uACFC \xB7 \uB178\uB4DC ${report.nodeCount}\uAC1C` : `\u274C \uAC80\uC99D \uC2E4\uD328 \xB7 \uC624\uB958 ${report.errors.length}\uAC74 (\uC544\uBB34\uAC83\uB3C4 \uB9CC\uB4E4\uC9C0 \uC54A\uC558\uC5B4\uC694)`
    );
    for (const error of report.errors) {
      lines.push(`- [${error.code}] ${error.path}: ${error.message}`);
      if (error.suggestion) lines.push(`  \u21B3 \uC81C\uC548: ${error.suggestion}`);
    }
    if (report.mappings.length > 0) {
      lines.push(`\u{1F501} \uC790\uB3D9 \uB9E4\uD551 ${report.mappings.length}\uAC74:`);
      for (const mapping of report.mappings) {
        lines.push(`- [${mapping.code}] ${mapping.path}: ${mapping.message}`);
      }
    }
    if (report.usedComponents.length > 0) {
      lines.push(
        `\u{1F9E9} \uC0AC\uC6A9 \uCEF4\uD3EC\uB10C\uD2B8: ${report.usedComponents.map((c) => `${c.id}\xD7${c.count}`).join(", ")}`
      );
    }
    if (report.usedTokens.length > 0) {
      lines.push(`\u{1F3A8} \uC0AC\uC6A9 \uD1A0\uD070: ${report.usedTokens.join(", ")}`);
    }
    if (assembly && assembly.missingComponentIds.length > 0) {
      lines.push(
        `\u26A0\uFE0F \uC544\uC9C1 \uB3D9\uAE30\uD654\uB418\uC9C0 \uC54A\uC740 \uCEF4\uD3EC\uB10C\uD2B8: ${assembly.missingComponentIds.join(", ")} \u2014 Components/Sync \uD0ED\uC5D0\uC11C \uBA3C\uC800 \uC0DD\uC131\xB7\uB3D9\uAE30\uD654\uD558\uC138\uC694`
      );
    }
    if (assembly && assembly.unappliedContentProps.length > 0) {
      lines.push(
        `\u26A0\uFE0F Figma \uC778\uC2A4\uD134\uC2A4\uC5D0 \uC790\uB3D9 \uC801\uC6A9\uB418\uC9C0 \uC54A\uC544 \uC218\uB3D9 \uC785\uB825\uC774 \uD544\uC694\uD55C \uB0B4\uC6A9 ${assembly.unappliedContentProps.length}\uAC74: ` + assembly.unappliedContentProps.map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`).join(", ")
      );
    }
    if (assembly && assembly.attemptedContentProps.length > 0) {
      lines.push(
        `\u2139\uFE0F \uB77C\uBCA8 \uB808\uC774\uC5B4\xB7\uC0C1\uD0DC variant\uAC00 \uC77C\uCE58\uD558\uBA74 \uC790\uB3D9 \uC801\uC6A9\uC744 \uC2DC\uB3C4\uD558\uB294 \uB0B4\uC6A9 ${assembly.attemptedContentProps.length}\uAC74(\uBD88\uC77C\uCE58 \uC2DC \uC218\uB3D9 \uC785\uB825): ` + assembly.attemptedContentProps.map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`).join(", ")
      );
    }
    if (assembly && assembly.unappliedDesignProps.length > 0) {
      lines.push(
        `\u26A0\uFE0F \uB3D9\uAE30\uD654\uB41C variant \uC138\uD2B8\uC5D0 \uC5C6\uC5B4 \uB2E4\uB978 variant\uB85C \uC870\uB9BD\uB418\uB294 \uB514\uC790\uC778 \uCD95 ${assembly.unappliedDesignProps.length}\uAC74: ` + assembly.unappliedDesignProps.map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`).join(", ")
      );
    }
    if (assembly && assembly.unappliedLayoutProps.length > 0) {
      lines.push(
        `\u26A0\uFE0F Figma \uC778\uC2A4\uD134\uC2A4\uC5D0 \uC790\uB3D9 \uC801\uC6A9\uB418\uC9C0 \uC54A\uC544 \uC218\uB3D9 \uC870\uC815\uC774 \uD544\uC694\uD55C \uB808\uC774\uC544\uC6C3 ${assembly.unappliedLayoutProps.length}\uAC74: ` + assembly.unappliedLayoutProps.map((u) => `${u.path} (${u.componentId}) ${u.prop}=${JSON.stringify(u.value)}`).join(", ")
      );
    }
    for (const warning of warnings ?? []) {
      lines.push(`\u26A0\uFE0F ${warning}`);
    }
    return lines;
  }
  function planCompositionAssembly(plan, manifest, existing) {
    const byId = new Map(manifest.components.map((c) => [c.id, c]));
    const steps = [];
    const missing = /* @__PURE__ */ new Set();
    const variantNamesByPath = /* @__PURE__ */ new Map();
    const matchNode = (component) => {
      const byManifestId = existing.find((node) => node.manifestId === component.id);
      if (byManifestId) return byManifestId;
      const names = legacyFigmaNames(component);
      return existing.find(
        (node) => !node.manifestId && (names.includes(node.name) || isLegacySingleComponentName(component, node.name))
      ) ?? null;
    };
    const walk = (node, path) => {
      const component = byId.get(node.component);
      const match = component ? matchNode(component) : null;
      if (!match) missing.add(node.component);
      variantNamesByPath.set(path, match?.variantNames);
      const childPaths = [];
      const slotPlacements = [];
      const step = {
        path,
        componentId: node.component,
        figmaName: component ? figmaComponentSetName(component) : node.component,
        existingNodeId: match?.nodeId ?? null,
        action: match ? "instantiate" : "missing-report",
        // Components whose real prop is `variable` spell the same design
        // axis that way in a plan; assembly must carry it or the synced
        // set's first variant is instantiated whatever was requested.
        variant: typeof node.props?.variant === "string" ? node.props.variant : typeof node.props?.variable === "string" ? node.props.variable : null,
        type: typeof node.props?.componentType === "string" ? node.props.componentType : typeof node.props?.type === "string" ? node.props.type : null,
        status: typeof node.props?.status === "string" ? node.props.status : null,
        size: typeof node.props?.size === "string" ? node.props.size : null,
        text: typeof node.props?.children === "string" ? node.props.children : null,
        contentProps: Object.fromEntries(
          Object.entries(node.props ?? {}).filter(
            ([key, value]) => !["variant", "variable", "componentType", "type", "status", "size", "children"].includes(key) && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
          )
        ),
        layout: node.layout ?? {},
        tokenRefs: node.tokenRefs ?? [],
        childPaths,
        slotPlacements
      };
      steps.push(step);
      const defaultPaths = [];
      (node.children ?? []).forEach((child, i) => {
        const childPath = `${path}.children[${i}]`;
        childPaths.push(childPath);
        defaultPaths.push(childPath);
        walk(child, childPath);
      });
      if (defaultPaths.length > 0) slotPlacements.push({ slot: "default", childPaths: defaultPaths });
      for (const [slot, slotNodes] of Object.entries(node.slots ?? {})) {
        const paths = [];
        slotNodes.forEach((child, i) => {
          const childPath = `${path}.slots.${slot}[${i}]`;
          childPaths.push(childPath);
          paths.push(childPath);
          walk(child, childPath);
        });
        if (paths.length > 0) slotPlacements.push({ slot, childPaths: paths });
      }
    };
    walk(plan.root, "root");
    const collect = (pick) => steps.flatMap(
      (step) => pick(step).map((prop) => ({
        path: step.path,
        componentId: step.componentId,
        prop,
        value: prop === "children" ? step.text ?? "" : step.contentProps[prop]
      }))
    );
    const unappliedContentProps = collect(unappliedFigmaContentProps);
    const attemptedContentProps = collect(attemptedFigmaContentProps);
    const unappliedLayoutProps = steps.filter((step) => step.childPaths.length === 0).flatMap(
      (step) => Object.entries(step.layout).map(([prop, value]) => ({
        path: step.path,
        componentId: step.componentId,
        prop,
        value
      }))
    );
    const CAPTURED_STATUSES = ["default", "hover", "disabled"];
    const unappliedDesignProps = steps.filter((step) => step.action === "instantiate").flatMap((step) => {
      const names = variantNamesByPath.get(step.path);
      const axisApplied = (axis, value) => names && names.length > 0 ? pickVariantByAxes(names, { [axis]: value }).matched : null;
      const out = [];
      const push = (prop, value) => out.push({ path: step.path, componentId: step.componentId, prop, value });
      if (step.variant && axisApplied("variant", step.variant) === false) {
        push("variant", step.variant);
      }
      if (step.type && axisApplied("type", step.type) === false) {
        push("type", step.type);
      }
      if (step.status && !CAPTURED_STATUSES.includes(step.status) && axisApplied("status", step.status) !== true) {
        push("status", step.status);
      }
      if (step.size && step.size !== "md" && axisApplied("size", step.size) !== true) {
        push("size", step.size);
      }
      return out;
    });
    return {
      steps,
      missingComponentIds: [...missing].sort(),
      ready: missing.size === 0,
      unappliedContentProps,
      attemptedContentProps,
      codeOnlyContentProps: collect(codeOnlyFigmaContentProps),
      unappliedLayoutProps,
      unappliedDesignProps,
      contentComplete: unappliedContentProps.length === 0 && attemptedContentProps.length === 0 && unappliedLayoutProps.length === 0 && unappliedDesignProps.length === 0
    };
  }
  var FIGMA_TEXT_CONTENT_PROPS = /* @__PURE__ */ new Set([
    "label",
    "title",
    "description",
    "placeholder",
    "content",
    "trigger",
    "caption",
    "fallback",
    "brand",
    "copyright",
    "emptyText",
    "helperText",
    "error",
    "loadingText",
    "separator"
  ]);
  var FIGMA_RAW_VALUE_COMPONENTS = /* @__PURE__ */ new Set(["input", "textarea", "date-picker"]);
  var FIGMA_OPTION_VALUE_COMPONENTS = /* @__PURE__ */ new Set(["select", "combobox", "token-select"]);
  function figmaVisibleDefaultValue(step) {
    const value = step.contentProps.defaultValue;
    if (typeof value !== "string" || value === "") return null;
    if (FIGMA_RAW_VALUE_COMPONENTS.has(step.componentId)) {
      if (step.componentId === "input" && step.contentProps.inputType === "password") {
        return "\u2022".repeat([...value].length);
      }
      return value;
    }
    if (FIGMA_OPTION_VALUE_COMPONENTS.has(step.componentId)) {
      const options = step.contentProps.options;
      if (typeof options !== "string") return null;
      const match = parsePlanOptions(options, "options").options?.find((o) => o.value === value);
      return match ? match.label : null;
    }
    return null;
  }
  var FIGMA_EMPTY_COLLECTION_PROP = {
    accordion: "items",
    "dropdown-menu": "items",
    "command-palette": "items",
    select: "options",
    combobox: "options",
    "token-select": "options",
    tree: "data",
    chart: "data",
    table: "rows"
  };
  var FIGMA_LOADING_NEEDS_EMPTY = /* @__PURE__ */ new Set([
    "accordion",
    "dropdown-menu",
    "tree",
    "token-select"
  ]);
  function figmaCollectionIsEmpty(step) {
    const prop = FIGMA_EMPTY_COLLECTION_PROP[step.componentId];
    if (!prop) return false;
    const value = step.contentProps[prop];
    return value === void 0 || typeof value === "string" && value.trim() === "";
  }
  function isFigmaHiddenConditionalCopyProp(step, prop) {
    if (prop === "separator" && step.componentId === "breadcrumb") {
      const items = step.contentProps.items;
      const count = typeof items === "string" && items.trim() !== "" ? parsePlanOptions(items, "items", void 0, { allowHref: true }).options?.length ?? 0 : step.text ? step.text.split("/").filter((part) => part.trim() !== "").length : 0;
      return count < 2;
    }
    if (prop === "fallback" && step.componentId === "avatar") {
      const src = step.contentProps.src;
      return typeof src === "string" && src !== "";
    }
    if (prop === "helperText") {
      const error = step.contentProps.error;
      return typeof error === "string" && error !== "";
    }
    if (prop === "loadingText") {
      if (step.contentProps.loading !== true) return true;
      return FIGMA_LOADING_NEEDS_EMPTY.has(step.componentId) && !figmaCollectionIsEmpty(step);
    }
    if (prop === "emptyText") {
      if (!(step.componentId in FIGMA_EMPTY_COLLECTION_PROP)) return false;
      return step.contentProps.loading === true || !figmaCollectionIsEmpty(step);
    }
    return false;
  }
  function figmaContentTextAssignments(step) {
    const visibleDefault = figmaVisibleDefaultValue(step);
    const assignments = Object.entries(step.contentProps).filter(
      ([prop, value]) => FIGMA_TEXT_CONTENT_PROPS.has(prop) && typeof value === "string" && value !== "" && // A shown value replaces the placeholder on screen; writing
      // both would put copy the prototype never displays into Figma.
      !(prop === "placeholder" && visibleDefault !== null) && !isFigmaHiddenConditionalCopyProp(step, prop)
    ).map(([prop, value]) => ({
      prop,
      // required renders as "label *" in every labelled component, so
      // the marker rides along with the label text into Figma instead
      // of leaving required as an impossible manual-input instruction.
      value: prop === "label" && step.contentProps.required === true && !value.trimEnd().endsWith("*") ? `${value} *` : value
    }));
    if (visibleDefault !== null) {
      assignments.push({
        prop: "defaultValue",
        value: visibleDefault,
        // Synced scenes name the shown-value layer after the value or the
        // placeholder it replaces, rarely after the prop itself.
        layerNames: ["defaultValue", "value", "selected", "placeholder"]
      });
    }
    return assignments;
  }
  function planFigmaTextWrites(step, textNodes) {
    const assignments = figmaContentTextAssignments(step);
    const used = /* @__PURE__ */ new Set();
    const writes = [];
    const unwritten = [];
    for (const { prop, value, layerNames } of assignments) {
      if (prop === "separator" && step.componentId === "breadcrumb") {
        const targets = textNodes.filter(
          (n) => !used.has(n.id) && n.name.toLowerCase().includes("separator")
        );
        if (targets.length === 0) {
          unwritten.push({ prop, value });
        } else {
          for (const target2 of targets) {
            used.add(target2.id);
            writes.push({ prop, value, nodeId: target2.id });
          }
        }
        continue;
      }
      let named;
      for (const layerName of layerNames ?? [prop]) {
        named = textNodes.find(
          (n) => !used.has(n.id) && n.name.toLowerCase().includes(layerName.toLowerCase())
        );
        if (named) break;
      }
      const target = named ?? (assignments.length === 1 && (!step.text || isFigmaNonVisibleChildrenText(step)) && textNodes.length === 1 ? textNodes[0] : void 0);
      if (target) {
        used.add(target.id);
        writes.push({ prop, value, nodeId: target.id });
      } else {
        unwritten.push({ prop, value });
      }
    }
    if (step.text && !figmaChildrenLabelSequence(step) && !isFigmaNonVisibleChildrenText(step)) {
      const target = textNodes.find((n) => !used.has(n.id));
      if (target) {
        used.add(target.id);
        writes.push({ prop: "children", value: step.text, nodeId: target.id });
      } else {
        unwritten.push({ prop: "children", value: step.text });
      }
    }
    return { writes, unwritten };
  }
  var FIGMA_ITEMS_TEXT_COMPONENTS = /* @__PURE__ */ new Set([
    "stepper",
    "bottom-nav",
    "breadcrumb",
    "dropdown-menu",
    "command-palette"
  ]);
  var FIGMA_OPTIONS_TEXT_COMPONENTS = /* @__PURE__ */ new Set(["radio", "toggle-group"]);
  function figmaChildrenLabelSequence(step) {
    if (!step.text) return null;
    if (step.componentId === "tabs") {
      const tabs = parsePlanTabLabels(step.text).tabs;
      return tabs && tabs.length > 0 ? tabs.map((t) => t.label) : null;
    }
    if (["breadcrumb", "stepper", "bottom-nav"].includes(step.componentId)) {
      const items = step.contentProps.items;
      if (typeof items === "string" && items.trim() !== "") return null;
      const labels = splitPlanSlashLabels(step.text);
      return labels.length > 0 ? labels : null;
    }
    return null;
  }
  var FIGMA_CHILDREN_NEVER_VISIBLE = /* @__PURE__ */ new Set([
    "progress",
    "table",
    "pagination",
    "calendar",
    "chart",
    "command-palette",
    "separator",
    "skeleton",
    "theme-switcher",
    "tree",
    "media",
    "footer"
  ]);
  var FIGMA_CHILDREN_LABEL_COMPONENTS = /* @__PURE__ */ new Set([
    "input",
    "textarea",
    "select",
    "combobox",
    "date-picker",
    "token-select",
    "rating",
    "checkbox",
    "switch",
    "slider",
    "radio",
    "toggle-group"
  ]);
  function isFigmaNonVisibleChildrenText(step) {
    if (!step.text) return false;
    if (FIGMA_CHILDREN_NEVER_VISIBLE.has(step.componentId)) return true;
    const props = step.contentProps;
    const has = (prop) => typeof props[prop] === "string" && props[prop].trim() !== "";
    if (FIGMA_CHILDREN_LABEL_COMPONENTS.has(step.componentId)) return has("label");
    if (step.componentId === "avatar") return has("fallback") || has("src");
    if (step.componentId === "accordion") return has("items");
    if (step.componentId === "dropdown-menu") return has("trigger");
    if (["breadcrumb", "stepper", "bottom-nav"].includes(step.componentId)) {
      return has("items");
    }
    return false;
  }
  function figmaStructuredTextSequences(step) {
    const sequences = [];
    const childrenLabels = figmaChildrenLabelSequence(step);
    if (childrenLabels) sequences.push({ props: ["children"], labels: childrenLabels });
    if (step.componentId === "table") {
      const parsed = parsePlanTable(step.contentProps.columns, step.contentProps.rows);
      if (parsed.table) {
        const labels = [
          ...(parsed.table.columns ?? []).map((c) => c.label),
          ...(parsed.table.rows ?? []).flat()
        ];
        if (labels.length > 0) {
          sequences.push({
            props: ["columns", "rows"].filter((p) => p in step.contentProps),
            labels
          });
        }
      }
      return sequences;
    }
    const prop = FIGMA_ITEMS_TEXT_COMPONENTS.has(step.componentId) ? "items" : FIGMA_OPTIONS_TEXT_COMPONENTS.has(step.componentId) ? "options" : null;
    if (prop && typeof step.contentProps[prop] === "string") {
      const parsed = parsePlanOptions(step.contentProps[prop], prop, void 0, {
        allowHref: true,
        allowBadge: true
      });
      if (parsed.options && !parsed.options.some((o) => o.badge)) {
        sequences.push({ props: [prop], labels: parsed.options.map((o) => o.label) });
      }
    }
    return sequences;
  }
  function matchFigmaTextSequence(labels, existingTexts) {
    if (labels.length === 0) return null;
    const slots = existingTexts.map((text, index) => ({ text: text.trim(), index })).filter(({ text }) => text !== "" && !/^\d+$/.test(text) && !/^[✓✔›»>→/·•|—–-]+$/.test(text)).map(({ index }) => index);
    return slots.length === labels.length ? slots : null;
  }
  var FIGMA_CODE_ONLY_PROPS = /* @__PURE__ */ new Set([
    "name",
    "form",
    "buttonType",
    "id",
    "className",
    "href",
    "autoFocus",
    "as",
    "tabIndex",
    "lang",
    "dir",
    "inert",
    "locale",
    "target",
    "rel",
    "download",
    "inputType",
    "autoComplete",
    "minLength",
    "maxLength",
    "pattern",
    "inputMode",
    "enterKeyHint",
    "spellCheck",
    "autoCapitalize",
    "autoCorrect",
    "accept",
    "multiple",
    "autoResize",
    "closeOnBackdrop",
    "closeOnEscape",
    "live",
    "duration",
    "pageHrefTemplate",
    "persistKey",
    // Aria-only names: they label a control/region for assistive tech and
    // have no visible text layer in Figma (like aria-* above).
    "removeLabel",
    "regionLabel"
  ]);
  function isFigmaCodeOnlyProp(prop) {
    return FIGMA_CODE_ONLY_PROPS.has(prop) || prop.startsWith("aria-");
  }
  var FIGMA_STATE_VARIANT_SYNONYMS = {
    disabled: ["disabled"],
    loading: ["loading"],
    defaultChecked: ["checked", "on", "true"],
    indeterminate: ["indeterminate"]
  };
  var FIGMA_FALSE_DEFAULT_PROPS = /* @__PURE__ */ new Set([
    ...Object.keys(FIGMA_STATE_VARIANT_SYNONYMS),
    "readOnly",
    "required",
    // hidden=false is how a synced instance already shows.
    "hidden"
  ]);
  function isFigmaAppliedVisibilityProp(step, prop) {
    return prop === "hidden" && step.contentProps[prop] === true;
  }
  var FIGMA_INDEX_STATE_PROPS = {
    stepper: "current",
    pagination: "currentPage",
    "bottom-nav": "active",
    calendar: "selected",
    tree: "selectedId",
    accordion: "openIds"
  };
  function isFigmaDefaultIndexProp(step, prop) {
    if (step.componentId === "pagination" && prop === "currentPage") {
      return step.contentProps[prop] === 1;
    }
    if (step.componentId === "bottom-nav" && prop === "active") {
      const items = step.contentProps.items;
      if (typeof items !== "string") return false;
      const parsed = parsePlanOptions(items, "items", void 0, {
        allowHref: true,
        allowBadge: true
      });
      const firstEnabled = parsed.options?.find((o) => !o.disabled);
      return firstEnabled !== void 0 && step.contentProps[prop] === firstEnabled.value;
    }
    return false;
  }
  function figmaIndexStateProps(step) {
    const prop = FIGMA_INDEX_STATE_PROPS[step.componentId];
    if (!prop || !(prop in step.contentProps)) return [];
    if (isFigmaDefaultIndexProp(step, prop)) return [];
    return [prop];
  }
  var FIGMA_SELECTION_COMPONENTS = /* @__PURE__ */ new Set(["tabs", "toggle-group", "radio"]);
  function isFigmaDefaultSelectionProp(step, prop) {
    if (prop !== "defaultValue" || step.componentId !== "tabs") return false;
    if (typeof step.text !== "string") return false;
    const parsed = parsePlanTabLabels(step.text);
    const firstEnabled = parsed.tabs?.find((t) => !t.disabled);
    return firstEnabled !== void 0 && step.contentProps[prop] === firstEnabled.label;
  }
  function figmaSelectionStateProps(step) {
    if (!FIGMA_SELECTION_COMPONENTS.has(step.componentId)) return [];
    const value = step.contentProps.defaultValue;
    if (typeof value !== "string" || value === "") return [];
    if (isFigmaDefaultSelectionProp(step, "defaultValue")) return [];
    return ["defaultValue"];
  }
  var FIGMA_NUMERIC_STATE_PROPS = {
    slider: "defaultValue",
    rating: "defaultValue",
    progress: "value"
  };
  function isFigmaDefaultNumericProp(step, prop) {
    if (FIGMA_NUMERIC_STATE_PROPS[step.componentId] !== prop) return false;
    const value = step.contentProps[prop];
    if (typeof value !== "number") return false;
    if (step.componentId === "slider") {
      const min = step.contentProps.min;
      return value <= (typeof min === "number" && Number.isFinite(min) ? min : 0);
    }
    return value <= 0;
  }
  function figmaNumericStateProps(step) {
    const prop = FIGMA_NUMERIC_STATE_PROPS[step.componentId];
    if (!prop) return [];
    const value = step.contentProps[prop];
    if (typeof value !== "number" || !Number.isFinite(value)) return [];
    if (isFigmaDefaultNumericProp(step, prop)) return [];
    return [prop];
  }
  var FIGMA_NUMERIC_CONFIG_DEFAULTS = {
    slider: { min: 0, max: 100, showValue: false },
    rating: { max: 5 },
    progress: { max: 100, showValue: false }
  };
  function isFigmaDefaultNumericConfigProp(step, prop) {
    const defaults = FIGMA_NUMERIC_CONFIG_DEFAULTS[step.componentId];
    return !!defaults && prop in defaults && step.contentProps[prop] === defaults[prop];
  }
  function isFigmaCodeOnlyNumericConfigProp(step, prop) {
    return step.componentId === "slider" && prop === "step";
  }
  var FIGMA_CALENDAR_DATE_CONFIG_PROPS = ["min", "max"];
  function figmaDateConfigProps(step) {
    if (step.componentId !== "calendar") return [];
    return FIGMA_CALENDAR_DATE_CONFIG_PROPS.filter((prop) => {
      const value = step.contentProps[prop];
      return typeof value === "string" && value !== "";
    });
  }
  function isFigmaCodeOnlyConstraintProp(step, prop) {
    if (step.componentId === "date-picker") return prop === "min" || prop === "max";
    if (step.componentId === "input") return prop === "min" || prop === "max" || prop === "step";
    return false;
  }
  var FIGMA_BOOLEAN_CONFIG_DEFAULTS = {
    button: { isIconOnly: false },
    input: { clearable: false, passwordToggle: false },
    textarea: { clearable: false },
    select: { clearable: false },
    combobox: { clearable: false },
    "date-picker": { clearable: false },
    "toggle-group": { clearable: false },
    rating: { clearable: false },
    calendar: { clearable: false },
    "token-select": {
      clearable: false,
      showColorSwatch: true,
      showVarId: true,
      showValueBadge: true
    },
    modal: { showCloseButton: true },
    sheet: { showCloseButton: true },
    offcanvas: { showCloseButton: true },
    toast: { showCloseButton: true },
    alert: { showCloseButton: false },
    card: { interactive: false },
    container: { gutters: true, center: true },
    nav: { fluid: false },
    navbar: { sticky: false, bordered: true },
    sidebar: { collapsed: false },
    skeleton: { circle: false },
    table: { striped: false, hoverable: true },
    chart: { showGrid: true, showPoints: true, showLabels: true, showTooltip: true },
    "theme-switcher": { showModeBadge: true },
    section: { bordered: false },
    media: { bordered: false },
    stack: { wrap: false }
  };
  function isFigmaDefaultBooleanConfigProp(step, prop) {
    const defaults = FIGMA_BOOLEAN_CONFIG_DEFAULTS[step.componentId];
    return !!defaults && prop in defaults && step.contentProps[prop] === defaults[prop];
  }
  function figmaBooleanConfigProps(step) {
    const defaults = FIGMA_BOOLEAN_CONFIG_DEFAULTS[step.componentId];
    if (!defaults) return [];
    return Object.keys(defaults).filter(
      (prop) => prop in step.contentProps && typeof step.contentProps[prop] === "boolean" && !isFigmaDefaultBooleanConfigProp(step, prop)
    );
  }
  function figmaNumericConfigProps(step) {
    const defaults = FIGMA_NUMERIC_CONFIG_DEFAULTS[step.componentId];
    if (!defaults) return [];
    return Object.keys(defaults).filter(
      (prop) => prop in step.contentProps && !isFigmaDefaultNumericConfigProp(step, prop)
    );
  }
  function figmaStateVariantProps(step) {
    return [
      ...Object.keys(step.contentProps).filter(
        (prop) => prop in FIGMA_STATE_VARIANT_SYNONYMS && step.contentProps[prop] === true
      ),
      ...figmaIndexStateProps(step),
      ...figmaSelectionStateProps(step),
      ...figmaNumericStateProps(step),
      ...figmaNumericConfigProps(step),
      ...figmaDateConfigProps(step),
      ...figmaBooleanConfigProps(step)
    ];
  }
  function figmaStateVariantGroups(step) {
    return figmaStateVariantProps(step).map((prop) => {
      if (prop in FIGMA_STATE_VARIANT_SYNONYMS) return FIGMA_STATE_VARIANT_SYNONYMS[prop];
      const value = String(step.contentProps[prop]).toLowerCase();
      if (prop === "defaultValue" && figmaNumericStateProps(step).includes(prop)) {
        return [`defaultvalue=${value}`, `value=${value}`];
      }
      if (prop === "defaultValue") {
        return [`defaultvalue=${value}`, `selected=${value}`, `value=${value}`, `active=${value}`];
      }
      return [`${prop.toLowerCase()}=${value}`];
    });
  }
  function isFigmaFalseDefaultProp(step, prop) {
    return FIGMA_FALSE_DEFAULT_PROPS.has(prop) && step.contentProps[prop] === false;
  }
  function isFigmaEmptyDefaultProp(step, prop) {
    return prop === "defaultValue" && step.contentProps[prop] === "";
  }
  function isFigmaHiddenPlaceholderProp(step, prop) {
    return prop === "placeholder" && figmaVisibleDefaultValue(step) !== null;
  }
  function codeOnlyFigmaContentProps(step) {
    return [
      ...isFigmaNonVisibleChildrenText(step) ? ["children"] : [],
      ...Object.keys(step.contentProps).filter(
        (prop) => isFigmaCodeOnlyProp(prop) || isFigmaFalseDefaultProp(step, prop) || isFigmaEmptyDefaultProp(step, prop) || isFigmaHiddenPlaceholderProp(step, prop) || isFigmaHiddenConditionalCopyProp(step, prop) || isFigmaDefaultIndexProp(step, prop) || isFigmaDefaultSelectionProp(step, prop) || isFigmaDefaultNumericProp(step, prop) || isFigmaDefaultNumericConfigProp(step, prop) || isFigmaCodeOnlyNumericConfigProp(step, prop) || isFigmaCodeOnlyConstraintProp(step, prop) || isFigmaDefaultBooleanConfigProp(step, prop)
      )
    ];
  }
  function attemptedFigmaContentProps(step) {
    return [
      ...figmaStructuredTextSequences(step).flatMap((sequence) => sequence.props),
      ...figmaStateVariantProps(step)
    ];
  }
  function unappliedFigmaContentProps(step) {
    const applied = new Set(figmaContentTextAssignments(step).map((a) => a.prop));
    if (applied.has("label") && step.contentProps.required === true) applied.add("required");
    const attempted = new Set(attemptedFigmaContentProps(step));
    return Object.keys(step.contentProps).filter(
      (prop) => !applied.has(prop) && !attempted.has(prop) && !isFigmaCodeOnlyProp(prop) && !isFigmaFalseDefaultProp(step, prop) && !isFigmaEmptyDefaultProp(step, prop) && !isFigmaHiddenPlaceholderProp(step, prop) && !isFigmaHiddenConditionalCopyProp(step, prop) && !isFigmaDefaultIndexProp(step, prop) && !isFigmaDefaultSelectionProp(step, prop) && !isFigmaDefaultNumericProp(step, prop) && !isFigmaDefaultNumericConfigProp(step, prop) && !isFigmaCodeOnlyNumericConfigProp(step, prop) && !isFigmaCodeOnlyConstraintProp(step, prop) && !isFigmaDefaultBooleanConfigProp(step, prop) && !isFigmaAppliedVisibilityProp(step, prop)
    );
  }
  function pickVariantByAxes(names, wanted) {
    const { state = [], ...designAxes } = wanted;
    const axes = Object.entries(designAxes).filter(([, v]) => v);
    if (names.length === 0) return { index: -1, matched: false };
    if (axes.length === 0 && state.length === 0) return { index: 0, matched: true };
    let best = 0;
    let bestScore = -1;
    names.forEach((name, i) => {
      const parsed = /* @__PURE__ */ new Map();
      const segments = [];
      for (const part of name.split(",")) {
        const eq = part.indexOf("=");
        if (eq > 0) parsed.set(part.slice(0, eq).trim().toLowerCase(), part.slice(eq + 1).trim().toLowerCase());
        else segments.push(part.trim().toLowerCase());
      }
      let score = 0;
      for (const [axis, value] of axes) {
        const v = value.toLowerCase();
        const axisKeys = axis === "variant" ? ["variant", "variable"] : [axis.toLowerCase()];
        if (axisKeys.some((key) => parsed.get(key) === v) || segments.includes(v)) score += 1;
      }
      const parsedValues = [...parsed.values()];
      for (const group of state) {
        if (group.some((synonym) => {
          const eq = synonym.indexOf("=");
          return eq > 0 ? parsed.get(synonym.slice(0, eq)) === synonym.slice(eq + 1) : parsedValues.includes(synonym) || segments.includes(synonym);
        })) {
          score += 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    return { index: best, matched: bestScore === axes.length + state.length };
  }
  function pickFigmaVariant(names, wanted) {
    const { state = [], ...design } = wanted;
    const { index } = pickVariantByAxes(names, wanted);
    const picked = index >= 0 ? [names[index]] : [];
    return {
      index,
      designMatched: picked.length > 0 && pickVariantByAxes(picked, design).matched,
      stateMatched: state.length === 0 || picked.length > 0 && pickVariantByAxes(picked, { state }).matched
    };
  }
  function figmaSlotFrameNames(slot) {
    return [`slot:${slot}`, `slot/${slot}`, `AtomSlot / ${slot}`];
  }

  // src/driftReport.ts
  function shortHash(hash) {
    return hash ? hash.slice(0, 8) : "(none)";
  }
  function classifyComponent(component, manifest, matches) {
    const expectedName = figmaComponentSetName(component);
    const base = {
      kind: "component",
      id: component.id,
      expectedName
    };
    if (matches.length === 0) {
      return {
        ...base,
        status: "never-synced",
        figmaNodeId: null,
        figmaName: null,
        evidence: ["registered in the manifest but no Figma node carries its stamp"],
        suggestedAction: "sync-first-time"
      };
    }
    const node = matches[0];
    const evidence = [];
    if (matches.length > 1) {
      evidence.push(
        `${matches.length} Figma nodes carry the same manifest stamp (${matches.map((m) => m.name).join(", ")}); only the first is classified`
      );
    }
    if (node.present === false) {
      return {
        ...base,
        status: "figma-missing",
        figmaNodeId: node.nodeId,
        figmaName: node.name,
        evidence: [...evidence, "stamp record exists but the Figma node is gone"],
        suggestedAction: "re-sync-or-keep-missing"
      };
    }
    const acceptedNames = legacyFigmaNames(component);
    const nameDiverges = node.isComponentSet && !acceptedNames.includes(node.name) && !isLegacySingleComponentName(component, node.name);
    if (nameDiverges) {
      evidence.push(`Figma name "${node.name}" differs from manifest name "${expectedName}"`);
    }
    let variantsDiverge = false;
    if (node.variantNames) {
      const duplicates = node.variantNames.filter(
        (name, index) => node.variantNames.indexOf(name) !== index
      );
      if (duplicates.length > 0) {
        variantsDiverge = true;
        evidence.push(`duplicate variant names in Figma: ${[...new Set(duplicates)].join(", ")}`);
      }
      const expectsVariants = (component.variants?.length ?? 0) > 0 || (component.types?.length ?? 0) > 0;
      if (node.isComponentSet && expectsVariants && node.variantNames.length === 0) {
        return {
          ...base,
          status: "figma-missing",
          figmaNodeId: node.nodeId,
          figmaName: node.name,
          evidence: [
            ...evidence,
            "component set has no variants in Figma but the manifest registers variants/types"
          ],
          suggestedAction: "re-sync-or-keep-missing"
        };
      }
      if (node.expectedVariantNames) {
        const missing = node.expectedVariantNames.filter((n) => !node.variantNames.includes(n));
        const extra = node.variantNames.filter((n) => !node.expectedVariantNames.includes(n));
        if (missing.length > 0 || extra.length > 0) {
          variantsDiverge = true;
          if (missing.length > 0) evidence.push(`variants missing in Figma: ${missing.join(", ")}`);
          if (extra.length > 0) evidence.push(`variants only in Figma: ${extra.join(", ")}`);
        }
      }
    }
    if (nameDiverges || variantsDiverge) {
      return {
        ...base,
        status: "figma-renamed",
        figmaNodeId: node.nodeId,
        figmaName: node.name,
        evidence,
        suggestedAction: "rename-back-or-keep"
      };
    }
    const fingerprint = componentFingerprint(component);
    const codeEvidence = [];
    if (!node.fingerprint) {
      codeEvidence.push("node carries a manifest stamp but no fingerprint; cannot verify sync state");
    } else if (node.fingerprint !== fingerprint) {
      codeEvidence.push(
        `fingerprint changed since last sync (stamp ${shortHash(node.fingerprint)} -> manifest ${shortHash(fingerprint)}); includes token value changes via tokenValueHash`
      );
    }
    if (node.slotHostNames && (component.slots?.length ?? 0) > 0) {
      const missingHosts = planSlotHostFrames(component.slots, node.slotHostNames).filter((spec) => spec.action === "create").map((spec) => spec.frameName);
      if (missingHosts.length > 0) {
        codeEvidence.push(
          `slot host frame(s) missing in Figma: ${missingHosts.join(", ")}; re-sync creates them so plan children land inside instances`
        );
      }
    }
    if (node.currentSceneHash && node.sceneHash && node.currentSceneHash !== node.sceneHash) {
      codeEvidence.push(
        `captured scene changed since last sync (stamp ${shortHash(node.sceneHash)} -> current ${shortHash(node.currentSceneHash)})`
      );
    }
    if (codeEvidence.length > 0) {
      return {
        ...base,
        status: "code-changed",
        figmaNodeId: node.nodeId,
        figmaName: node.name,
        evidence: [...evidence, ...codeEvidence],
        suggestedAction: "re-sync-from-code"
      };
    }
    if (node.contentHash && node.contentHash !== manifest.contentHash) {
      evidence.push(
        `synced under an older manifest (stamp ${shortHash(node.contentHash)} -> current ${shortHash(manifest.contentHash)}) but this component is unchanged`
      );
    }
    return {
      ...base,
      status: "in-sync",
      figmaNodeId: node.nodeId,
      figmaName: node.name,
      evidence: evidence.length > 0 ? evidence : ["fingerprint and name match the manifest"],
      suggestedAction: "none"
    };
  }
  function buildDriftReport(manifest, snapshot) {
    const entries = [];
    const registeredIds = new Set(manifest.components.map((c) => c.id));
    const stampedById = /* @__PURE__ */ new Map();
    for (const node of snapshot.components) {
      if (!node.manifestId) continue;
      const list = stampedById.get(node.manifestId) ?? [];
      list.push(node);
      stampedById.set(node.manifestId, list);
    }
    for (const component of manifest.components) {
      entries.push(classifyComponent(component, manifest, stampedById.get(component.id) ?? []));
    }
    for (const [stampId, nodes] of stampedById) {
      if (registeredIds.has(stampId)) continue;
      for (const node of nodes) {
        entries.push({
          kind: "component",
          id: stampId,
          status: "removed-from-manifest",
          figmaNodeId: node.nodeId,
          figmaName: node.name,
          expectedName: null,
          evidence: [
            `stamp id "${stampId}" is no longer registered in the manifest`,
            ...node.fingerprint ? [] : ["stamp has no fingerprint; provenance cannot be verified"]
          ],
          suggestedAction: "keep-as-is"
        });
      }
    }
    const tokenIds = manifest.tokens?.ids ?? [];
    const knownTokens = new Set(tokenIds);
    const stampedVariables = /* @__PURE__ */ new Map();
    for (const variable of snapshot.variables) {
      if (!variable.tokenId) continue;
      const list = stampedVariables.get(variable.tokenId) ?? [];
      list.push(variable);
      stampedVariables.set(variable.tokenId, list);
    }
    for (const tokenId of tokenIds) {
      const matches = stampedVariables.get(tokenId) ?? [];
      if (matches.length === 0) {
        entries.push({
          kind: "variable",
          id: tokenId,
          status: "never-synced",
          figmaNodeId: null,
          figmaName: null,
          expectedName: tokenId,
          evidence: ["registered token but no Figma variable carries its stamp"],
          suggestedAction: "sync-first-time"
        });
        continue;
      }
      const variable = matches[0];
      const evidence = [];
      if (matches.length > 1) {
        evidence.push(`${matches.length} Figma variables carry the same token stamp`);
      }
      if (variable.contentHash && variable.contentHash !== manifest.contentHash) {
        entries.push({
          kind: "variable",
          id: tokenId,
          status: "code-changed",
          figmaNodeId: variable.variableId,
          figmaName: variable.name,
          expectedName: tokenId,
          evidence: [
            ...evidence,
            `variable synced under an older manifest (stamp ${shortHash(variable.contentHash)} -> current ${shortHash(manifest.contentHash)}); token value may have changed`
          ],
          suggestedAction: "re-sync-from-code"
        });
      } else {
        entries.push({
          kind: "variable",
          id: tokenId,
          status: "in-sync",
          figmaNodeId: variable.variableId,
          figmaName: variable.name,
          expectedName: tokenId,
          evidence: evidence.length > 0 ? evidence : ["token stamp matches the current manifest"],
          suggestedAction: "none"
        });
      }
    }
    for (const [tokenId, variables] of stampedVariables) {
      if (knownTokens.has(tokenId)) continue;
      for (const variable of variables) {
        entries.push({
          kind: "variable",
          id: tokenId,
          status: "unknown-stamp",
          figmaNodeId: variable.variableId,
          figmaName: variable.name,
          expectedName: null,
          evidence: [`variable stamp token id "${tokenId}" is not in the manifest`],
          suggestedAction: "inspect-manually"
        });
      }
    }
    for (const item of snapshot.instructions ?? []) {
      entries.push({
        kind: "instructions",
        id: item.target,
        status: !item.present ? "never-synced" : item.inSync ? "in-sync" : "code-changed",
        figmaNodeId: null,
        figmaName: null,
        expectedName: item.target,
        evidence: [
          !item.present ? "generated AI instruction block is missing" : item.inSync ? "generated AI instruction block matches the manifest" : "generated AI instruction block is stale vs the manifest; run atomsystem instructions --write"
        ],
        suggestedAction: item.present && item.inSync ? "none" : "re-sync-from-code"
      });
    }
    const counts = {
      "in-sync": 0,
      "code-changed": 0,
      "figma-renamed": 0,
      "figma-missing": 0,
      "removed-from-manifest": 0,
      "never-synced": 0,
      "unknown-stamp": 0
    };
    for (const entry of entries) counts[entry.status]++;
    return {
      manifestContentHash: manifest.contentHash,
      entries,
      counts,
      clean: entries.every((entry) => entry.status === "in-sync")
    };
  }
  var STATUS_ICON = {
    "in-sync": "\u2705",
    "code-changed": "\u{1F504}",
    "figma-renamed": "\u270F\uFE0F",
    "figma-missing": "\u2753",
    "removed-from-manifest": "\u{1F5C4}\uFE0F",
    "never-synced": "\u2B1C",
    "unknown-stamp": "\u26A0\uFE0F"
  };
  var ACTION_LABEL = {
    none: "\uC870\uCE58 \uC5C6\uC74C",
    "re-sync-from-code": "\uCF54\uB4DC\uC5D0\uC11C \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uBA74 \uAC31\uC2E0\uB428 (\uBA85\uC2DC\uC801\uC73C\uB85C \uC2E4\uD589\uD560 \uB54C\uB9CC)",
    "rename-back-or-keep": "\uC774\uB984\uC744 \uB418\uB3CC\uB9AC\uAC70\uB098 Figma \uCABD \uC774\uB984\uC744 \uC720\uC9C0 (\uC790\uB3D9\uC73C\uB85C \uB36E\uC9C0 \uC54A\uC74C)",
    "re-sync-or-keep-missing": "\uB2E4\uC2DC \uB3D9\uAE30\uD654\uD574 \uBCF5\uC6D0\uD558\uAC70\uB098 \uC5C6\uB294 \uC0C1\uD0DC \uC720\uC9C0",
    "keep-as-is": "\uADF8\uB300\uB85C \uC720\uC9C0 (\uC0AD\uC81C\uD558\uC9C0 \uC54A\uC74C)",
    "remove-manually": "\uD544\uC694\uD558\uBA74 Figma\uC5D0\uC11C \uC9C1\uC811 \uC0AD\uC81C",
    "sync-first-time": "\uCC98\uC74C \uB3D9\uAE30\uD654 \uD544\uC694",
    "inspect-manually": "\uC9C1\uC811 \uD655\uC778 \uD544\uC694 (\uC790\uB3D9 \uC0AD\uC81C\uD558\uC9C0 \uC54A\uC74C)"
  };
  function summarizeSlotDrift(report) {
    const missingHostComponentIds = report.entries.filter((e) => e.evidence.some((ev) => ev.includes("slot host frame(s) missing"))).map((e) => e.id);
    const line = missingHostComponentIds.length === 0 ? "\u{1F9E9} slot host: \uB204\uB77D \uC5C6\uC74C (plan \uC790\uC2DD\uC774 \uC778\uC2A4\uD134\uC2A4 \uC548\uC5D0 \uBC30\uCE58\uB429\uB2C8\uB2E4)" : `\u{1F9E9} slot host \uB204\uB77D ${missingHostComponentIds.length}\uAC1C: ${missingHostComponentIds.join(", ")} \u2014 \uC7AC\uB3D9\uAE30\uD654\uD558\uBA74 \uC0DD\uC131\uB429\uB2C8\uB2E4`;
    return { missingHostComponentIds, line };
  }
  function formatDriftReportLines(report) {
    const c = report.counts;
    const lines = [
      `\u{1F9ED} drift \uAC80\uC0AC: \uC77C\uCE58 ${c["in-sync"]} \xB7 \uCF54\uB4DC \uBCC0\uACBD ${c["code-changed"]} \xB7 Figma \uC774\uB984/\uBCC0\uD615 \uBCC0\uACBD ${c["figma-renamed"]} \xB7 Figma\uC5D0\uC11C \uC5C6\uC74C ${c["figma-missing"]} \xB7 manifest\uC5D0\uC11C \uC81C\uAC70\uB428 ${c["removed-from-manifest"]} \xB7 \uBBF8\uB3D9\uAE30\uD654 ${c["never-synced"]} \xB7 \uC54C \uC218 \uC5C6\uB294 stamp ${c["unknown-stamp"]}`
    ];
    lines.push(summarizeSlotDrift(report).line);
    if (report.clean) {
      lines.push("\u2705 \uBAA8\uB4E0 \uB4F1\uB85D \uCEF4\uD3EC\uB10C\uD2B8\xB7\uD1A0\uD070\uC774 manifest\uC640 \uC77C\uCE58\uD569\uB2C8\uB2E4.");
      return lines;
    }
    for (const entry of report.entries) {
      if (entry.status === "in-sync") continue;
      lines.push(
        `${STATUS_ICON[entry.status]} [${entry.status}] ${entry.kind} ${entry.id}` + (entry.figmaName ? ` \u2014 Figma: "${entry.figmaName}"` : "") + ` \xB7 ${entry.evidence.join("; ")} \xB7 \uC81C\uC548: ${ACTION_LABEL[entry.suggestedAction]}`
      );
    }
    lines.push("\u2139\uFE0F \uC774 \uAC80\uC0AC\uB294 \uC544\uBB34\uAC83\uB3C4 \uBC14\uAFB8\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uC870\uC815\uC740 \uBA85\uC2DC\uC801\uC73C\uB85C \uC120\uD0DD\uD560 \uB54C\uB9CC \uC801\uC6A9\uB429\uB2C8\uB2E4.");
    return lines;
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
  function variantNamesAfterSync(node, variantScenes) {
    if (node?.type === "COMPONENT_SET" && Array.isArray(node.children)) {
      return node.children.filter((child) => child.type === "COMPONENT").map((child) => child.name);
    }
    return variantScenes.map((scene) => scene?.name).filter((name) => typeof name === "string" && name.trim().length > 0);
  }
  function stampManifestData(node, componentId, fingerprint, manifest, sceneHash, variantNames, syncMode) {
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.manifestId, componentId);
    setPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint, fingerprint);
    if (manifest) {
      setPluginDataSafe(node, PLUGIN_DATA_KEYS.contentHash, manifest.contentHash);
      setPluginDataSafe(node, PLUGIN_DATA_KEYS.schemaVersion, String(manifest.schemaVersion));
    }
    if (sceneHash) setPluginDataSafe(node, PLUGIN_DATA_KEYS.sceneHash, sceneHash);
    if (syncMode) setPluginDataSafe(node, PLUGIN_DATA_KEYS.syncMode, syncMode);
    if (variantNames) {
      setPluginDataSafe(
        node,
        PLUGIN_DATA_KEYS.variantNames,
        encodeVariantNamesStamp(variantNames) ?? ""
      );
    }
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
          (node) => node.type === "COMPONENT_SET" || node.type === "COMPONENT" && node.parent?.type !== "COMPONENT_SET" || // Instance-composition frames for local composite components.
          node.type === "FRAME" && getPluginDataSafe(node, PLUGIN_DATA_KEYS.syncMode) === "instances"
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
          isComponentSet: node.type === "COMPONENT_SET",
          // Real variant names let the dry-run judge every design axis
          // against what is actually synced, not the capture defaults.
          variantNames: node.type === "COMPONENT_SET" ? node.children.filter((c) => c.type === "COMPONENT").map((c) => c.name) : void 0
        });
        nodeById[node.id] = node;
      }
    }
    return { existing, nodeById };
  }
  function ensureSlotHostFrames(node, slots) {
    if (!slots || slots.length === 0) return 0;
    const variants = node.type === "COMPONENT_SET" ? node.children.filter((c) => c.type === "COMPONENT") : [node];
    let created = 0;
    for (const variant of variants) {
      let names = [];
      try {
        names = variant.findAll(() => true).map((n) => n.name);
      } catch (e) {
      }
      for (const spec of planSlotHostFrames(slots, names)) {
        if (spec.action !== "create") continue;
        const host = figma.createFrame();
        host.name = spec.frameName;
        host.layoutMode = "VERTICAL";
        host.primaryAxisSizingMode = "AUTO";
        host.counterAxisSizingMode = "AUTO";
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
    const compositeMode = payload?.compositeMode === "component-set" ? "component-set" : "instances";
    const compositePlan = planCompositeSync(
      effectiveManifest,
      sets.map((setSpec) => setSpec.componentId),
      compositeMode
    );
    if (compositePlan.errors.length > 0) {
      throw new Error(compositePlan.errors.join("; "));
    }
    const compositeEntryById = {};
    for (const entry of compositePlan.entries) compositeEntryById[entry.componentId] = entry;
    const setSpecById = {};
    for (const setSpec of sets) setSpecById[setSpec.componentId] = setSpec;
    const orderedSets = compositePlan.entries.map((entry) => setSpecById[entry.componentId]).filter(Boolean);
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
    let slotHostsCreated = 0;
    const slotsById = {};
    for (const c of effectiveManifest.components) slotsById[c.id] = c.slots;
    let totalVariants = 0;
    let setPosY = 0;
    for (const node of Object.values(nodeById)) {
      if (node.parent === figma.currentPage) {
        setPosY = Math.max(setPosY, node.y + node.height + 100);
      }
    }
    const syncedNodeByManifestId = {};
    for (const node of existing) {
      if (node.manifestId && nodeById[node.nodeId]) {
        syncedNodeByManifestId[node.manifestId] = nodeById[node.nodeId];
      }
    }
    let compositeFrames = 0;
    const batchPlan = planBatchSync(
      orderedSets.map((setSpec) => ({ componentId: setSpec.componentId, setSpec })),
      {
        batchSize: typeof payload?.batchSize === "number" ? payload.batchSize : void 0,
        completedIds: Array.isArray(payload?.completedIds) ? payload.completedIds : void 0
      }
    );
    const batchSummary = await runBatchSync(batchPlan, async ({ setSpec }) => {
      const entry = entryById[setSpec.componentId];
      const variantScenes = Array.isArray(setSpec.variants) ? setSpec.variants : [];
      totalVariants += variantScenes.length;
      if (!entry) return "unchanged";
      const sceneHash = sha256Hex(canonicalStringify(variantScenes));
      let existingNode = entry.existingNodeId ? nodeById[entry.existingNodeId] : null;
      const compositeEntryPre = compositeEntryById[setSpec.componentId];
      if (compositeEntryPre && existingNode && (compositeEntryPre.mode === "instances" && existingNode.type !== "FRAME" || compositeEntryPre.mode === "component-set" && existingNode.type === "FRAME")) {
        existingNode.remove();
        delete syncedNodeByManifestId[entry.componentId];
        existingNode = null;
      }
      const compositeEntry = compositeEntryById[setSpec.componentId];
      if (compositeEntry?.mode === "instances") {
        const missing = compositeEntry.dependencies.filter(
          (dep) => !syncedNodeByManifestId[dep]
        );
        if (missing.length > 0) {
          throw new Error(
            `${setSpec.componentId} composedOf \uC758\uC874 \uCEF4\uD3EC\uB10C\uD2B8\uAC00 Figma\uC5D0 \uC5C6\uC2B5\uB2C8\uB2E4: ${missing.join(", ")} \u2014 \uD568\uAED8 \uC120\uD0DD\uD574 \uB3D9\uAE30\uD654\uD558\uC138\uC694`
          );
        }
        let frame = existingNode && existingNode.type === "FRAME" ? existingNode : null;
        const frameExisted = Boolean(frame);
        if (frame && entry.action === "unchanged" && frame.children.filter((c) => c.type === "INSTANCE" || c.type === "FRAME").length === compositeEntry.dependencies.length) {
          stampManifestData(frame, entry.componentId, entry.fingerprint, manifest, sceneHash, void 0, "instances");
          counts.unchanged++;
          createdNodes.push(frame);
          syncedNodeByManifestId[entry.componentId] = frame;
          return "unchanged";
        }
        if (!frame) {
          frame = figma.createFrame();
          frame.x = 0;
          frame.y = setPosY;
          figma.currentPage.appendChild(frame);
        }
        frame.name = entry.figmaName;
        frame.layoutMode = "VERTICAL";
        frame.itemSpacing = 16;
        frame.paddingTop = 16;
        frame.paddingBottom = 16;
        frame.paddingLeft = 16;
        frame.paddingRight = 16;
        frame.primaryAxisSizingMode = "AUTO";
        frame.counterAxisSizingMode = "AUTO";
        for (const child of [...frame.children]) {
          child.remove();
        }
        for (const dep of compositeEntry.dependencies) {
          const depNode = syncedNodeByManifestId[dep];
          if (depNode.type === "FRAME") {
            frame.appendChild(depNode.clone());
            continue;
          }
          const mainComponent = depNode.type === "COMPONENT_SET" ? depNode.defaultVariant : depNode;
          frame.appendChild(mainComponent.createInstance());
        }
        if (!frameExisted) setPosY += frame.height + 100;
        stampManifestData(frame, entry.componentId, entry.fingerprint, manifest, sceneHash, void 0, "instances");
        compositeFrames++;
        if (frameExisted) counts.updated++;
        else counts.created++;
        createdNodes.push(frame);
        syncedNodeByManifestId[entry.componentId] = frame;
        return frameExisted ? "updated" : "created";
      }
      if (existingNode && entry.action !== "create") {
        const storedSceneHash = getPluginDataSafe(existingNode, PLUGIN_DATA_KEYS.sceneHash);
        if (entry.action === "unchanged" && storedSceneHash === sceneHash) {
          stampManifestData(
            existingNode,
            entry.componentId,
            entry.fingerprint,
            manifest,
            sceneHash,
            variantNamesAfterSync(existingNode, variantScenes),
            compositeEntry ? "component-set" : void 0
          );
          slotHostsCreated += ensureSlotHostFrames(existingNode, slotsById[entry.componentId]);
          counts.unchanged++;
          createdNodes.push(existingNode);
          syncedNodeByManifestId[entry.componentId] = existingNode;
          return "unchanged";
        }
        const result = updateExistingComponentNode(existingNode, setSpec, entry, manifest, sceneHash);
        slotHostsCreated += ensureSlotHostFrames(result.node, slotsById[entry.componentId]);
        counts.updated++;
        if (entry.adopt) counts.adopted++;
        for (const name of result.retainedVariants) {
          retainedVariants.push(`${entry.componentId}: ${name}`);
        }
        createdNodes.push(result.node);
        syncedNodeByManifestId[entry.componentId] = result.node;
        return "updated";
      }
      const compNodes = buildVariantComponents(setSpec);
      if (compNodes.length > 1) {
        const componentSet = figma.combineAsVariants(compNodes, figma.currentPage);
        componentSet.name = entry.figmaName;
        componentSet.description = setSpec.description || "";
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
          compositeEntry ? "component-set" : void 0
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
          compositeEntry ? "component-set" : void 0
        );
        slotHostsCreated += ensureSlotHostFrames(single, slotsById[entry.componentId]);
        createdNodes.push(single);
        syncedNodeByManifestId[entry.componentId] = single;
        counts.created++;
      }
      return "created";
    }, (done, total) => {
      figma.ui.postMessage({
        type: "BATCH_SYNC_PROGRESS",
        payload: { done, total, line: formatBatchProgressLine(done, total) }
      });
    });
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
        skippedIds: batchPlan.skippedIds
      },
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
  function pickVariantComponent(node, step) {
    const stateGroups = figmaStateVariantGroups(step);
    if (node.type !== "COMPONENT_SET") {
      return { component: node, designMatched: true, stateMatched: stateGroups.length === 0 };
    }
    const children = node.children.filter((c) => c.type === "COMPONENT");
    if (children.length === 0) {
      return { component: node.defaultVariant, designMatched: false, stateMatched: stateGroups.length === 0 };
    }
    const names = children.map((c) => c.name);
    const design = {
      variant: step.variant ?? void 0,
      type: step.type ?? void 0,
      status: step.status ?? void 0,
      size: step.size ?? void 0
    };
    const { index, designMatched, stateMatched } = pickFigmaVariant(names, {
      ...design,
      state: stateGroups
    });
    const component = children[index] ?? node.defaultVariant;
    return { component, designMatched, stateMatched };
  }
  async function setTextNodeCharacters(textNode, text) {
    try {
      const font = textNode.fontName;
      if (font && font.family) await figma.loadFontAsync(font);
      textNode.characters = text;
      return true;
    } catch (e) {
      return false;
    }
  }
  async function applyInstanceContentProps(instance, step, warnings) {
    const textNodes = instance.findAll((n) => n.type === "TEXT");
    const planned = planFigmaTextWrites(
      step,
      textNodes.map((n) => ({ id: n.id, name: n.name }))
    );
    const used = new Set(planned.writes.map((w) => w.nodeId));
    const warnUnplaced = (prop, value) => warnings.push(
      prop === "children" ? `${step.path} (${step.componentId}): text "${value}" has no writable text layer in the synced component; set it manually in Figma` : `${step.path} (${step.componentId}): content prop "${prop}"="${value}" has no matching text layer in the synced component; set it manually in Figma`
    );
    for (const { prop, value, nodeId } of planned.writes) {
      const target = textNodes.find((n) => n.id === nodeId);
      if (!target || !await setTextNodeCharacters(target, value)) {
        warnUnplaced(prop, value);
      }
    }
    for (const { prop, value } of planned.unwritten) warnUnplaced(prop, value);
    const appliedStructured = /* @__PURE__ */ new Set();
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
      )
    ]) {
      if (prop === "children") {
        warnUnplaced("children", step.text ?? "");
      } else {
        warnings.push(
          `${step.path} (${step.componentId}): content prop "${prop}"=${JSON.stringify(step.contentProps[prop])} is not applied to the Figma instance automatically; set it manually in Figma`
        );
      }
    }
  }
  function backgroundPaints(tokenId, warn) {
    if (!tokenId) return [];
    const variable = findVariableByTokenId(tokenId, "color");
    if (!variable || variable.resolvedType !== "COLOR") {
      warn?.(
        `layout.backgroundToken=${JSON.stringify(tokenId)}: layout token variable ${variable ? `is ${variable.resolvedType}, not COLOR` : "not found in this Figma file"}; sync tokens first or set the background manually in Figma`
      );
      return [];
    }
    const paint = { type: "SOLID", color: { r: 1, g: 1, b: 1 } };
    try {
      return [figma.variables.setBoundVariableForPaint(paint, "color", variable)];
    } catch (e) {
      warn?.(
        `layout.backgroundToken=${JSON.stringify(tokenId)}: layout token variable could not be bound; set the background manually in Figma`
      );
      return [];
    }
  }
  function applyLayoutToFrame(frame, layout, clearBackground = false, warn) {
    frame.layoutMode = layout.direction === "horizontal" ? "HORIZONTAL" : "VERTICAL";
    const alignment = figmaAutoLayoutAlignment(layout);
    frame.primaryAxisAlignItems = alignment.primaryAxisAlignItems;
    frame.counterAxisAlignItems = alignment.counterAxisAlignItems;
    if (layout.backgroundToken || clearBackground) {
      frame.fills = backgroundPaints(layout.backgroundToken, warn);
    }
    for (const binding of figmaLayoutTokenBindings(layout)) {
      if (binding.prop === "backgroundToken") continue;
      const variable = findVariableByTokenId(binding.tokenId);
      if (!variable || variable.resolvedType !== binding.resolvedType) {
        warn?.(
          `layout.${binding.prop}=${JSON.stringify(binding.tokenId)}: layout token variable ${variable ? `is ${variable.resolvedType}, not ${binding.resolvedType}` : "not found in this Figma file"}; sync tokens first or set it manually in Figma`
        );
        continue;
      }
      let bound = true;
      for (const field of binding.fields) {
        try {
          frame.setBoundVariable(field, variable);
        } catch (e) {
          bound = false;
        }
      }
      if (!bound) {
        warn?.(
          `layout.${binding.prop}=${JSON.stringify(binding.tokenId)}: layout token variable could not be bound; set it manually in Figma`
        );
      }
    }
    if (alignment.stretchChildren) {
      for (const child of frame.children) {
        try {
          child.layoutAlign = "STRETCH";
        } catch (e) {
        }
      }
    }
  }
  function applyPlanVisibility(node, step) {
    if (step.contentProps.hidden === true) node.visible = false;
    return node;
  }
  async function assembleCompositionNode(node, stepByPath, nodeById, path, warnings) {
    const step = stepByPath[path];
    const source = nodeById[step.existingNodeId];
    const { component, designMatched, stateMatched } = pickVariantComponent(source, step);
    if (!designMatched) {
      warnings.push(
        `${path} (${step.componentId}): no synced variant matches variant=${step.variant ?? "-"} type=${step.type ?? "-"} status=${step.status ?? "-"} size=${step.size ?? "-"}; used "${component.name}"`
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
    const childEntries = [];
    (node.children ?? []).forEach(
      (child, i) => childEntries.push({ child, childPath: `${path}.children[${i}]`, slot: "default" })
    );
    for (const [slot, slotNodes] of Object.entries(node.slots ?? {})) {
      slotNodes.forEach(
        (child, i) => childEntries.push({ child, childPath: `${path}.slots.${slot}[${i}]`, slot })
      );
    }
    if (childEntries.length === 0) {
      for (const [prop, value] of Object.entries(step.layout)) {
        warnings.push(
          `${path} (${step.componentId}): layout.${prop}=${JSON.stringify(value)} is not applied to the Figma instance automatically; set it manually in Figma`
        );
      }
      return applyPlanVisibility(instance, step);
    }
    const assembled = [];
    for (const { child, childPath, slot } of childEntries) {
      assembled.push({
        node: await assembleCompositionNode(child, stepByPath, nodeById, childPath, warnings),
        slot
      });
    }
    const unplaced = [];
    const usedHosts = /* @__PURE__ */ new Set();
    for (const { node: childNode, slot } of assembled) {
      const names = figmaSlotFrameNames(slot);
      const host = instance.findOne(
        (n) => names.includes(n.name) && "appendChild" in n
      );
      let placed = false;
      if (host) {
        try {
          host.appendChild(childNode);
          placed = true;
          if (host.type === "FRAME") usedHosts.add(host);
        } catch (e) {
        }
      }
      if (!placed) unplaced.push(childNode);
    }
    if (unplaced.length === 0) {
      if (Object.keys(step.layout).length > 0) {
        let applied = false;
        const layoutWarnings = /* @__PURE__ */ new Set();
        for (const host of usedHosts) {
          try {
            applyLayoutToFrame(
              host,
              step.layout,
              false,
              (message) => layoutWarnings.add(`${path} (${step.componentId}): ${message}`)
            );
            applied = true;
          } catch (e) {
          }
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
    const frame = figma.createFrame();
    frame.name = `${step.figmaName} / composition`;
    frame.primaryAxisSizingMode = "AUTO";
    frame.counterAxisSizingMode = "AUTO";
    frame.appendChild(instance);
    for (const childNode of unplaced) frame.appendChild(childNode);
    applyLayoutToFrame(
      frame,
      step.layout,
      true,
      (message) => warnings.push(`${path} (${step.componentId}): ${message}`)
    );
    return applyPlanVisibility(frame, step);
  }
  function emptyCompositionReport(code, message, suggestion) {
    return {
      ok: false,
      errors: [{ path: "manifest", code, message, suggestion }],
      mappings: [],
      usedComponents: [],
      usedTokens: [],
      nodeCount: 0,
      manifestContentHash: null
    };
  }
  function resolveCompositionRequest(payload) {
    if (typeof payload?.requestText === "string") {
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
            manifestContentHash: null
          }
        };
      }
      return { request, parseReport: null };
    }
    return { request: payload?.request, parseReport: null };
  }
  function validateCompositionPlanDryRun(payload) {
    let manifest = null;
    try {
      manifest = requireValidManifest(payload);
    } catch (e) {
      const report2 = emptyCompositionReport("invalid-manifest", e.message);
      return {
        plan: null,
        report: report2,
        assembly: null,
        canAssemble: false,
        reason: "manifest\uB97C \uBA3C\uC800 \uBC14\uB85C\uC7A1\uC544\uC8FC\uC138\uC694",
        reportLines: formatCompositionReportLines(report2, null)
      };
    }
    if (!manifest) {
      const report2 = emptyCompositionReport(
        "invalid-manifest",
        "atom.manifest.json\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. Local Studio\uC5D0\uC11C Pull\uC744 \uBA3C\uC800 \uC2E4\uD589\uD558\uC138\uC694",
        "Sync & Inspect \uD0ED\uC5D0\uC11C Pull \uD6C4 \uB2E4\uC2DC \uAC80\uC99D\uD558\uC138\uC694"
      );
      return {
        plan: null,
        report: report2,
        assembly: null,
        canAssemble: false,
        reason: "manifest\uAC00 \uC5C6\uC5B4 \uAC80\uC99D\uD560 \uC218 \uC5C6\uC5B4\uC694",
        reportLines: formatCompositionReportLines(report2, null)
      };
    }
    const { request, parseReport } = resolveCompositionRequest(payload);
    if (parseReport) {
      return {
        plan: null,
        report: parseReport,
        assembly: null,
        canAssemble: false,
        reason: "JSON\uC744 \uBA3C\uC800 \uACE0\uCCD0\uC8FC\uC138\uC694",
        reportLines: formatCompositionReportLines(parseReport, null)
      };
    }
    const { plan, report } = validateCompositionRequest(request, manifest);
    const assembly = plan ? planCompositionAssembly(plan, manifest, collectExistingFigmaComponents().existing) : null;
    const gate = compositionCanAssemble(report, assembly);
    return {
      plan,
      report,
      assembly,
      canAssemble: gate.canAssemble,
      reason: gate.reason,
      reportLines: formatCompositionReportLines(report, assembly)
    };
  }
  async function assembleCompositionPlan(payload) {
    const manifest = requireValidManifest(payload);
    if (!manifest) {
      throw new Error("composition plan \uC870\uB9BD\uC5D0\uB294 atom.manifest.json\uC774 \uD544\uC694\uD569\uB2C8\uB2E4");
    }
    const { request, parseReport } = resolveCompositionRequest(payload);
    if (parseReport) {
      return {
        assembled: false,
        plan: null,
        report: parseReport,
        assembly: null,
        warnings: [],
        reportLines: formatCompositionReportLines(parseReport, null)
      };
    }
    const { plan, report } = validateCompositionRequest(request, manifest);
    if (!plan) {
      return {
        assembled: false,
        plan: null,
        report,
        assembly: null,
        warnings: [],
        reportLines: formatCompositionReportLines(report, null)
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
        warnings: [],
        reportLines: formatCompositionReportLines(report, assembly)
      };
    }
    const stepByPath = {};
    for (const step of assembly.steps) stepByPath[step.path] = step;
    const warnings = [];
    const assembledRoot = await assembleCompositionNode(
      plan.root,
      stepByPath,
      nodeById,
      "root",
      warnings
    );
    let root = assembledRoot;
    if (plan.layout && Object.keys(plan.layout).length > 0) {
      const frame = figma.createFrame();
      frame.primaryAxisSizingMode = "AUTO";
      frame.counterAxisSizingMode = "AUTO";
      frame.appendChild(assembledRoot);
      applyLayoutToFrame(
        frame,
        plan.layout,
        true,
        (message) => warnings.push(`plan layout: ${message}`)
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
        `\u{1F9E9} "${plan.name}" \uC870\uB9BD \uC644\uB8CC \xB7 \uB178\uB4DC ${report.nodeCount}\uAC1C`,
        ...formatCompositionReportLines(report, assembly, warnings)
      ]
    };
  }
  function collectDriftSnapshot() {
    const snapshot = { components: [], variables: [] };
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
        if (!manifestId) continue;
        snapshot.components.push({
          nodeId: node.id,
          name: node.name,
          isComponentSet: node.type === "COMPONENT_SET",
          manifestId,
          fingerprint: getPluginDataSafe(node, PLUGIN_DATA_KEYS.fingerprint) || null,
          contentHash: getPluginDataSafe(node, PLUGIN_DATA_KEYS.contentHash) || null,
          sceneHash: getPluginDataSafe(node, PLUGIN_DATA_KEYS.sceneHash) || null,
          variantNames: node.type === "COMPONENT_SET" ? node.children.filter((child) => child.type === "COMPONENT").map((child) => child.name) : void 0,
          // Absent/malformed stamp (legacy sync) decodes to undefined and
          // drift degrades to duplicate/empty-set checks only.
          expectedVariantNames: decodeVariantNamesStamp(
            getPluginDataSafe(node, PLUGIN_DATA_KEYS.variantNames)
          ),
          slotHostNames: (() => {
            try {
              const hosts = /* @__PURE__ */ new Set();
              const variants = node.type === "COMPONENT_SET" ? node.children.filter((c) => c.type === "COMPONENT") : [node];
              for (const variant of variants) {
                if ("findAll" in variant) {
                  for (const d of variant.findAll(() => true)) {
                    if (/^(slot[:/]|AtomSlot \/ )/.test(d.name)) hosts.add(d.name);
                  }
                }
              }
              return [...hosts];
            } catch (e) {
              return void 0;
            }
          })()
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
          contentHash: getPluginDataSafe(variable, PLUGIN_DATA_KEYS.contentHash) || null
        });
      }
    } catch (e) {
    }
    return snapshot;
  }
  function checkDrift(payload) {
    const manifest = requireValidManifest(payload);
    if (!manifest) {
      return {
        report: null,
        reportLines: [
          "\u274C atom.manifest.json\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
          "Sync \uD0ED\uC5D0\uC11C Local Studio Pull\uC744 \uBA3C\uC800 \uC2E4\uD589\uD55C \uB4A4 \uB2E4\uC2DC \uAC80\uC0AC\uD558\uC138\uC694."
        ]
      };
    }
    const snapshot = collectDriftSnapshot();
    if (Array.isArray(payload?.instructions)) snapshot.instructions = payload.instructions;
    const report = buildDriftReport(manifest, snapshot);
    return { report, reportLines: formatDriftReportLines(report) };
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
      } else if (msg.type === "VALIDATE_COMPOSITION_PLAN") {
        const result = validateCompositionPlanDryRun(msg.payload);
        figma.ui.postMessage({ type: "VALIDATE_COMPOSITION_PLAN_RESULT", payload: result });
      } else if (msg.type === "ASSEMBLE_COMPOSITION_PLAN") {
        const result = await assembleCompositionPlan(msg.payload);
        figma.ui.postMessage({ type: "ASSEMBLE_COMPOSITION_PLAN_RESULT", payload: result });
        if (result.assembled) {
          figma.notify(`\u{1F9E9} composition plan "${result.plan?.name}" \uC870\uB9BD \uC644\uB8CC (${result.report.nodeCount}\uAC1C \uB178\uB4DC)`);
        } else if (result.report.errors.length > 0) {
          figma.notify(`\u274C composition plan \uAC80\uC99D \uC2E4\uD328: ${result.report.errors[0].message}`, { error: true });
        } else {
          figma.notify(`\u26A0\uFE0F \uBA3C\uC800 \uB3D9\uAE30\uD654\uD574\uC57C \uD560 \uCEF4\uD3EC\uB10C\uD2B8: ${result.assembly?.missingComponentIds.join(", ")}`, { error: true });
        }
      } else if (msg.type === "CHECK_DRIFT") {
        const result = checkDrift(msg.payload);
        figma.ui.postMessage({ type: "DRIFT_REPORT_RESULT", payload: result });
        if (result.report) {
          figma.notify(
            result.report.clean ? "\u2705 drift \uC5C6\uC74C: \uBAA8\uB4E0 \uB4F1\uB85D \uD56D\uBAA9\uC774 manifest\uC640 \uC77C\uCE58\uD569\uB2C8\uB2E4." : "\u{1F9ED} drift \uAC80\uC0AC \uC644\uB8CC: \uBCF4\uACE0\uB97C \uD655\uC778\uD558\uC138\uC694 (\uC544\uBB34\uAC83\uB3C4 \uBC14\uAFB8\uC9C0 \uC54A\uC558\uC5B4\uC694)"
          );
        }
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
