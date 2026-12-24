import fs from 'fs';
import path from 'path';

const DESIGN_MD_DIR = path.resolve('public', 'design-md');
const OUTPUT_FILE = path.resolve('lib', 'data', 'awesomeThemes.ts');

function parseYamlScalar(rawValue) {
  const value = rawValue.trim();
  const quoted = value.match(/^(["'])(.*?)\1(?:\s+#.*)?$/);
  if (quoted) return quoted[2];

  // YAML inline comments start after whitespace. Keeping this separate from
  // the value matters for colors: `"#0070d5" # DJI Blue` is the hex color
  // only, not a CSS value containing a quote and comment text.
  return value.replace(/\s+#.*$/, '').trim();
}

function parseYamlFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const yamlText = match[1];
  const result = {};

  const lines = yamlText.split(/\r?\n/);
  let currentSection = null;
  let currentSubSection = null;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

    // Check indentation
    const indent = rawLine.search(/\S/);
    const line = rawLine.trim();

    if (indent === 0) {
      currentSection = null;
      currentSubSection = null;

      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        const key = line.slice(0, colonIdx).trim();
        let val = line.slice(colonIdx + 1).trim();

        if (val === '') {
          currentSection = key;
          result[key] = {};
        } else {
          // simple key-value
          val = parseYamlScalar(val);
          result[key] = val;
        }
      }
    } else if (indent === 2 && currentSection) {
      currentSubSection = null;
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        const key = line.slice(0, colonIdx).trim();
        let val = line.slice(colonIdx + 1).trim();

        if (val === '') {
          currentSubSection = key;
          result[currentSection][key] = {};
        } else {
          val = parseYamlScalar(val);
          result[currentSection][key] = val;
        }
      }
    } else if (indent >= 4 && currentSection && currentSubSection) {
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        const key = line.slice(0, colonIdx).trim();
        let val = line.slice(colonIdx + 1).trim();
        val = parseYamlScalar(val);
        result[currentSection][currentSubSection][key] = val;
      }
    }
  }

  return result;
}

function parsePx(val, fallback) {
  if (!val) return fallback;
  const num = parseInt(val.toString().replace(/[^0-9]/g, ''), 10);
  return isNaN(num) || num <= 0 ? fallback : num;
}

function parseNum(val, fallback) {
  if (!val) return fallback;
  const num = parseFloat(val);
  return isNaN(num) ? fallback : num;
}

// Extracted brand grays and the fallbacks below often sit below WCAG AA on
// the theme's own backgrounds (e.g. #8b95a1 secondary on white is 3.04:1,
// #b0b8c1 muted is 2.01:1); applying such a theme makes secondary labels
// unreadable. Blend the hue toward black or white — whichever reaches the
// target with the smaller shift — until it passes on both backgrounds.
function hexChannels(hex) {
  const clean = String(hex).replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16));
}

function relativeLuminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function ensureTextContrast(hex, backgrounds, target) {
  const rgb = hexChannels(hex);
  const bgs = backgrounds.map(hexChannels).filter(Boolean);
  if (!rgb || bgs.length === 0) return hex;
  if (bgs.every((bg) => contrastRatio(rgb, bg) >= target)) return hex;
  let best = null;
  for (const end of [[0, 0, 0], [255, 255, 255]]) {
    for (let step = 1; step <= 100; step++) {
      const t = step / 100;
      const blended = rgb.map((v, i) => Math.round(v + (end[i] - v) * t));
      if (bgs.every((bg) => contrastRatio(blended, bg) >= target)) {
        if (!best || t < best.t) best = { t, blended };
        break;
      }
    }
  }
  if (!best) return hex;
  return `#${best.blended.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// Filled surfaces carry white or near-black text, picked per fill at
// compile time; a mid-tone brand fill can miss AA with both (replicate
// red: white 4.37:1). Blend the fill the smaller shift until one of the
// two foregrounds reaches AA, so a theme swap never renders an
// unreadable primary/status label. The hover fill inherits the
// primary's text color, so it is blended against that same foreground.
const ON_FILL_LIGHT = '#ffffff';
const ON_FILL_DARK = '#0f172a';

function onFillText(fill) {
  const rgb = hexChannels(fill);
  if (!rgb) return ON_FILL_LIGHT;
  return contrastRatio(rgb, hexChannels(ON_FILL_DARK)) >
    contrastRatio(rgb, hexChannels(ON_FILL_LIGHT))
    ? ON_FILL_DARK
    : ON_FILL_LIGHT;
}

function ensureFillContrast(hex) {
  const rgb = hexChannels(hex);
  if (!rgb) return hex;
  if (contrastRatio(rgb, hexChannels(onFillText(hex))) >= 4.5) return hex;
  const candidates = [
    ensureTextContrast(hex, [ON_FILL_LIGHT], 4.5),
    ensureTextContrast(hex, [ON_FILL_DARK], 4.5),
  ];
  const distance = (candidate) =>
    hexChannels(candidate).reduce((sum, v, i) => sum + Math.abs(v - rgb[i]), 0);
  return candidates.sort((a, b) => distance(a) - distance(b))[0];
}

function classifyCategory(id) {
  const ai = ['claude', 'cohere', 'elevenlabs', 'minimax', 'mistral.ai', 'ollama', 'opencode.ai', 'replicate', 'runwayml', 'together.ai', 'voltagent', 'x.ai'];
  const dev = ['cursor', 'expo', 'lovable', 'raycast', 'superhuman', 'vercel', 'warp', 'linear.app', 'figma', 'framer', 'mintlify', 'sanity', 'sentry', 'webflow'];
  const fintech = ['binance', 'coinbase', 'kraken', 'mastercard', 'mercury', 'revolut', 'stripe', 'wise', '1win', 'nerdwallet'];
  const auto = ['bmw', 'bmw-m', 'bugatti', 'ferrari', 'lamborghini', 'renault', 'tesla', 'spacex', 'dji'];
  const tech = ['apple', 'meta', 'nvidia', 'oracle', 'ibm', 'hashicorp', 'mongodb', 'clickhouse', 'composio', 'slack', 'spotify', 'uber', 'sap', 'shopify', 'airbnb', 'airtable', 'notion', 'cal', 'clay', 'intercom', 'jobright', 'mydealz', 'pinterest', 'playstation', 'nintendo-2001', 'posthog', 'resend', 'theverge', 'vodafone', 'wired', 'zapier', 'starbucks', 'nike', 'oura'];

  if (ai.includes(id)) return 'AI & LLM';
  if (dev.includes(id)) return 'Developer Tools';
  if (fintech.includes(id)) return 'Fintech & Web3';
  if (auto.includes(id)) return 'Automotive & Luxury';
  return 'Tech & Lifestyle';
}

function formatBrandName(id, rawName) {
  if (rawName && typeof rawName === 'string' && rawName.length > 2) {
    const clean = rawName.replace(/[-_]design[-_]analysis/i, '').replace(/[-_]Inspired/i, '').trim();
    if (clean) return clean;
  }
  return id
    .split(/[-.]/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
}

function main() {
  if (!fs.existsSync(DESIGN_MD_DIR)) {
    console.error('Directory does not exist:', DESIGN_MD_DIR);
    return;
  }

  const entries = fs.readdirSync(DESIGN_MD_DIR, { withFileTypes: true });
  const themes = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folder = entry.name;
    const mdPath = path.join(DESIGN_MD_DIR, folder, 'DESIGN.md');

    if (!fs.existsSync(mdPath)) continue;

    const content = fs.readFileSync(mdPath, 'utf-8');
    const parsed = parseYamlFrontmatter(content);
    if (!parsed) continue;

    const colors = parsed.colors || {};
    const typo = parsed.typography || {};
    const isDarkHex = (hex) => {
      if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return false;
      const clean = hex.replace('#', '');
      if (clean.length === 3) {
        const r = parseInt(clean[0] + clean[0], 16);
        const g = parseInt(clean[1] + clean[1], 16);
        const b = parseInt(clean[2] + clean[2], 16);
        return (r * 299 + g * 587 + b * 114) / 1000 < 128;
      }
      if (clean.length < 6) return false;
      const r = parseInt(clean.substring(0, 2), 16);
      const g = parseInt(clean.substring(2, 4), 16);
      const b = parseInt(clean.substring(4, 6), 16);
      return (r * 299 + g * 587 + b * 114) / 1000 < 128;
    };

    const primary = ensureFillContrast(
      colors.primary || colors['brand-primary'] || colors['accent'] || '#3182f6',
    );
    const primaryHover = ensureTextContrast(
      colors['primary-hover'] || colors['primary-focus'] || colors['primary-deep'] || primary,
      [onFillText(primary)],
      4.5,
    );
    const bgPrimary = colors.canvas || colors.background || colors['surface-base'] || '#ffffff';
    const isDark = isDarkHex(bgPrimary);

    const primaryLight =
      colors['primary-soft'] ||
      colors['primary-subtle'] ||
      colors['primary-light'] ||
      (isDark ? `${primary}26` : '#e8f3ff');

    const bgSecondary =
      colors['surface'] ||
      colors['surface-1'] ||
      colors['surface-2'] ||
      colors['surface-card'] ||
      colors['card'] ||
      colors['canvas-soft'] ||
      (isDark ? '#23262d' : '#f8f9fa');

    const textBackgrounds = [bgPrimary, bgSecondary];
    const textPrimary = ensureTextContrast(
      colors.ink || colors.body || colors['text-primary'] || (isDark ? '#f0f2f5' : '#191f28'),
      textBackgrounds,
      4.5,
    );
    const textSecondary = ensureTextContrast(
      colors['ink-muted'] ||
        colors['ink-secondary'] ||
        colors['body-muted'] ||
        colors['muted'] ||
        (isDark ? '#9aa1b1' : '#8b95a1'),
      textBackgrounds,
      4.5,
    );

    const textMuted = ensureTextContrast(
      colors['ink-subtle'] ||
        colors['ink-mute-2'] ||
        colors['ink-tertiary'] ||
        colors['faint'] ||
        (isDark ? '#5c6470' : '#b0b8c1'),
      textBackgrounds,
      3,
    );

    const borderSubtle =
      colors.hairline ||
      colors['divider-soft'] ||
      colors['border-subtle'] ||
      colors['border'] ||
      (isDark ? '#2d2f33' : '#f2f4f6');

    const borderStrong =
      colors['hairline-strong'] ||
      colors['hairline-input'] ||
      colors['border-strong'] ||
      (isDark ? '#3d414a' : '#e5e8eb');

    const statusSuccess = ensureFillContrast(colors['semantic-success'] || colors['success'] || '#10b981');
    const statusDanger = ensureFillContrast(colors['semantic-danger'] || colors.ruby || colors['danger'] || '#f43f5e');
    const statusWarning = ensureFillContrast(colors['semantic-warning'] || colors.lemon || colors['warning'] || '#f59e0b');

    const radii = parsed.radii || parsed.rounded || {};
    const borderRadius = radii.md || radii.default || radii.base || radii.sm || '12px';

    // Typography finding helpers
    const typoEntries = Object.entries(typo);
    const getTypoItem = (names) => {
      for (const name of names) {
        if (typo[name]) return typo[name];
      }
      return null;
    };

    const h1Item = getTypoItem(['display-xl', 'hero-display', 'display-xxl', 'display-lg', 'display-1', 'title-1', 'headline-1']);
    const h2Item = getTypoItem(['display-lg', 'display-md', 'heading-xl', 'display-2', 'title-2', 'headline-2']);
    const h3Item = getTypoItem(['display-md', 'headline', 'heading-lg', 'display-3', 'card-title']);
    const h4Item = getTypoItem(['card-title', 'subhead', 'heading-md', 'lead']);
    const h5Item = getTypoItem(['subhead', 'lead', 'heading-sm', 'eyebrow']);
    const h6Item = getTypoItem(['button', 'eyebrow', 'caption-lg', 'label']);
    const bodyItem = getTypoItem(['body', 'body-lg', 'text-base', 'body-1']);
    const smItem = getTypoItem(['body-sm', 'caption', 'text-sm', 'body-2']);
    const xsItem = getTypoItem(['caption', 'micro', 'text-xs', 'fine-print']);

    const fontFamily =
      (h1Item && h1Item.fontFamily) ||
      (bodyItem && bodyItem.fontFamily) ||
      '"Pretendard Variable", Pretendard, system-ui, sans-serif';

    const cleanDesc = (parsed.description || '')
      .replace(/\r?\n/g, ' ')
      .replace(/"/g, '\\"')
      .slice(0, 240);

    themes.push({
      id: folder,
      name: formatBrandName(folder, parsed.name),
      category: classifyCategory(folder),
      description: cleanDesc,
      designMdPath: `/design-md/${folder}/DESIGN.md`,
      color: {
        primary,
        primaryHover,
        primaryLight,
        bgPrimary,
        bgSecondary,
        textPrimary,
        textSecondary,
        textMuted,
        borderSubtle,
        borderStrong,
        statusSuccess,
        statusDanger,
        statusWarning,
      },
      typography: {
        fontFamily,
        h1: {
          fontSize: parsePx(h1Item?.fontSize, 36),
          lineHeight: parseNum(h1Item?.lineHeight, 1.2),
          fontWeight: parsePx(h1Item?.fontWeight, 700),
          letterSpacing: h1Item?.letterSpacing || '-0.02em',
        },
        h2: {
          fontSize: parsePx(h2Item?.fontSize, 28),
          lineHeight: parseNum(h2Item?.lineHeight, 1.25),
          fontWeight: parsePx(h2Item?.fontWeight, 700),
          letterSpacing: h2Item?.letterSpacing || '-0.015em',
        },
        h3: {
          fontSize: parsePx(h3Item?.fontSize, 22),
          lineHeight: parseNum(h3Item?.lineHeight, 1.3),
          fontWeight: parsePx(h3Item?.fontWeight, 600),
          letterSpacing: h3Item?.letterSpacing || '-0.01em',
        },
        h4: {
          fontSize: parsePx(h4Item?.fontSize, 18),
          lineHeight: parseNum(h4Item?.lineHeight, 1.35),
          fontWeight: parsePx(h4Item?.fontWeight, 600),
          letterSpacing: h4Item?.letterSpacing || '-0.005em',
        },
        h5: {
          fontSize: parsePx(h5Item?.fontSize, 16),
          lineHeight: parseNum(h5Item?.lineHeight, 1.4),
          fontWeight: parsePx(h5Item?.fontWeight, 600),
          letterSpacing: h5Item?.letterSpacing || '0em',
        },
        h6: {
          fontSize: parsePx(h6Item?.fontSize, 14),
          lineHeight: parseNum(h6Item?.lineHeight, 1.45),
          fontWeight: parsePx(h6Item?.fontWeight, 600),
          letterSpacing: h6Item?.letterSpacing || '0em',
        },
        body: {
          fontSize: parsePx(bodyItem?.fontSize, 15),
          lineHeight: parseNum(bodyItem?.lineHeight, 1.55),
          fontWeight: parsePx(bodyItem?.fontWeight, 400),
          letterSpacing: bodyItem?.letterSpacing || '-0.005em',
        },
        sm: {
          fontSize: parsePx(smItem?.fontSize, 13),
          lineHeight: parseNum(smItem?.lineHeight, 1.5),
          fontWeight: parsePx(smItem?.fontWeight, 400),
          letterSpacing: smItem?.letterSpacing || '0em',
        },
        xs: {
          fontSize: parsePx(xsItem?.fontSize, 11),
          lineHeight: parseNum(xsItem?.lineHeight, 1.4),
          fontWeight: parsePx(xsItem?.fontWeight, 500),
          letterSpacing: xsItem?.letterSpacing || '0.01em',
        },
      },
      borderRadius,
    });
  }

  // Sort by brand name
  themes.sort((a, b) => a.name.localeCompare(b.name));

  const tsContent = `// Auto-generated from VoltAgent/awesome-design-md (84 Curated DESIGN.md files)
import { ThemeConfig } from './themeEditorDefaults';

export interface AwesomeDesignMdTheme {
  id: string;
  name: string;
  category: string;
  description: string;
  designMdPath: string;
  color: ThemeConfig['color'];
  typography: ThemeConfig['typography'];
  borderRadius: string;
}

export const AWESOME_DESIGN_MD_THEMES: AwesomeDesignMdTheme[] = ${JSON.stringify(themes, null, 2)};

export const AWESOME_CATEGORIES = [
  'All',
  'AI & LLM',
  'Developer Tools',
  'Fintech & Web3',
  'Tech & Lifestyle',
  'Automotive & Luxury',
] as const;
`;

  fs.writeFileSync(OUTPUT_FILE, tsContent, 'utf-8');
  console.log('Successfully generated ' + themes.length + ' themes into ' + OUTPUT_FILE);
}

main();
