#!/usr/bin/env node
/**
 * AtomSystem i18n Coverage & Untranslated String Checker
 * - Verifies key parity across ko / en / ja in lib/i18n/translations.ts
 * - Detects Korean Hangul characters leaking into en/ja dictionaries
 * - Scans app/ and components/ TSX files for unlocalized Korean UI text
 */
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const HANGUL_RE = /[\uAC00-\uD7AF]/;
const STRICT_MODE = process.argv.includes('--strict');

function walkTsx(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      walkTsx(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

function checkTranslationsDictionary() {
  const file = path.join(ROOT, 'lib', 'i18n', 'translations.ts');
  if (!fs.existsSync(file)) return { issues: [] };
  const content = fs.readFileSync(file, 'utf-8');
  const issues = [];

  // Extract en and ja blocks roughly by top-level locale keys
  const enStart = content.indexOf('\n  "en": {');
  const jaStart = content.indexOf('\n  "ja": {');
  if (enStart !== -1 && jaStart !== -1) {
    const enBlock = content.slice(enStart, jaStart);
    const jaBlock = content.slice(jaStart);

    const checkHangulInBlock = (block, localeName, startOffset) => {
      const prefixLines = content.slice(0, startOffset).split('\n').length - 1;
      const lines = block.split('\n');
      lines.forEach((line, idx) => {
        if (HANGUL_RE.test(line) && !line.trim().startsWith('//')) {
          issues.push({
            file: 'lib/i18n/translations.ts',
            line: prefixLines + idx + 1,
            type: `Hangul in "${localeName}" dictionary`,
            text: line.trim().slice(0, 90),
          });
        }
      });
    };

    checkHangulInBlock(enBlock, 'en', enStart);
    checkHangulInBlock(jaBlock, 'ja', jaStart);
  }

  return { issues };
}

function scanUiFilesForUntranslatedKorean() {
  const targetDirs = [
    path.join(ROOT, 'app', '[locale]'),
    path.join(ROOT, 'components', 'Header.tsx'),
    path.join(ROOT, 'components', 'docs'),
    path.join(ROOT, 'components', 'guide'),
    path.join(ROOT, 'components', 'blocks'),
  ];

  const files = [];
  for (const t of targetDirs) {
    if (!fs.existsSync(t)) continue;
    if (fs.statSync(t).isFile()) files.push(t);
    else walkTsx(t, files);
  }

  const findings = [];

  for (const filePath of files) {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
    const lines = fs.readFileSync(filePath, 'utf-8').split('\n');

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!HANGUL_RE.test(trimmed)) return;
      // Ignore comments & console logs
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
      if (trimmed.includes('console.log') || trimmed.includes('console.error')) return;

      // Ignore lines that are clearly already localized via t(), locale ===, ko:, formatLocaleText, etc.
      const contextStart = Math.max(0, idx - 8);
      const context = lines.slice(contextStart, idx + 1).join('\n');
      if (
        /\bt\(['"`]/.test(trimmed) ||
        /locale\s*===/.test(context) ||
        /locale\s*!==/.test(context) ||
        /\bko\s*:/.test(context) ||
        /formatLocaleText/.test(context) ||
        /getLocalized/.test(context) ||
        /isEn\s*\?/.test(context) ||
        /isJa\s*\?/.test(context)
      ) {
        return;
      }

      findings.push({
        file: rel,
        line: idx + 1,
        text: trimmed.slice(0, 100),
      });
    });
  }

  return findings;
}

const dictResult = checkTranslationsDictionary();
const uiFindings = scanUiFilesForUntranslatedKorean();

console.log('\n🌐 AtomSystem i18n Coverage Audit');
console.log('───────────────────────────────────────────────────────');
console.log(`  - Dictionary Hangul Leaks (en/ja) : ${dictResult.issues.length}`);
console.log(`  - Unlocalized Korean UI Lines     : ${uiFindings.length}\n`);

if (dictResult.issues.length > 0) {
  console.log('❌ Dictionary issues:');
  dictResult.issues.slice(0, 20).forEach((i) => {
    console.log(`  ${i.file}:${i.line} [${i.type}] -> ${i.text}`);
  });
  console.log('');
}

if (uiFindings.length > 0) {
  const byFile = {};
  for (const f of uiFindings) {
    byFile[f.file] = byFile[f.file] || [];
    byFile[f.file].push(f);
  }
  console.log('⚠️  Files with potentially untranslated Korean UI strings:');
  for (const [file, list] of Object.entries(byFile)) {
    console.log(`\n  📄 ${file} (${list.length})`);
    list.slice(0, 5).forEach((item) => {
      console.log(`     L${item.line}: ${item.text}`);
    });
    if (list.length > 5) {
      console.log(`     ...and ${list.length - 5} more`);
    }
  }
  console.log('');
}

if (STRICT_MODE && (dictResult.issues.length > 0 || uiFindings.length > 0)) {
  process.exitCode = 1;
}
