// Strict JSON parsing for authored inputs (composition plans, the token
// SSOT, templates, component specs). JSON.parse silently keeps only the
// last duplicate key, so {"component":"button","component":"input"}
// validated as an input and a duplicated token $value compiled while the
// first value was ignored — a silent wrong result. Refuse duplicates
// with the offending path instead of picking one.

export interface DuplicateJsonKey {
  path: string;
  key: string;
}

interface Frame {
  kind: 'object' | 'array';
  path: string;
  keys: Set<string>;
  index: number;
  pendingKey: string | null;
  expectKey: boolean;
}

const joinKey = (base: string, key: string) => (base ? `${base}.${key}` : key);

/**
 * Windows editors and PowerShell 5.1 write UTF-8 with a BOM by default.
 * A BOM'd authored JSON file is valid content JSON.parse rejects, so one
 * leading BOM is stripped at read time (never written back by this).
 */
export function stripUtf8Bom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Decode authored-file bytes by BOM. PowerShell 5.1 redirection and
 * Out-File write UTF-16LE with a BOM by default (not UTF-8), and some
 * Windows editors save UTF-16BE; reading those bytes as UTF-8 yields
 * replacement characters and a cryptic malformed-JSON refusal on a valid
 * file. No BOM means UTF-8 — unless the bytes are not valid UTF-8 at
 * all, in which case a Korean Windows editor's CP949/EUC-KR save is
 * retried before giving up: mapping those bytes latin1-style turned
 * hand-written Korean rules into mojibake that write paths then
 * persisted while reporting success. Decoded text never carries the BOM.
 */
export function decodeAuthoredText(bytes: Uint8Array): string {
  const isLe = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe;
  const isBe = bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff;
  if (isLe || isBe) {
    // Manual decode: the Figma plugin sandbox has no TextDecoder type.
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode(isLe ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]);
    }
    return stripUtf8Bom(out);
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  try {
    return stripUtf8Bom(decodeURIComponent(escape(binary)));
  } catch {
    // Not valid UTF-8: retry as EUC-KR (the WHATWG decoder covers the
    // CP949 superset Korean Windows editors write). fatal:true keeps
    // arbitrary binary on the old latin1 fallback instead of guessing.
    // The Figma plugin sandbox has no TextDecoder; guard for it.
    const Decoder = (
      globalThis as {
        TextDecoder?: new (
          label: string,
          options?: { fatal?: boolean },
        ) => { decode(input: Uint8Array): string };
      }
    ).TextDecoder;
    if (Decoder) {
      try {
        return stripUtf8Bom(new Decoder('euc-kr', { fatal: true }).decode(bytes));
      } catch {
        /* not EUC-KR either — fall through */
      }
    }
    return stripUtf8Bom(binary);
  }
}

/** Duplicate object keys in valid JSON text, in document order. */
export function findDuplicateJsonKeys(rawText: string): DuplicateJsonKey[] {
  const text = stripUtf8Bom(rawText);
  const duplicates: DuplicateJsonKey[] = [];
  const stack: Frame[] = [];
  const top = () => stack[stack.length - 1];
  const valuePath = (): string => {
    const frame = top();
    if (!frame) return '';
    return frame.kind === 'array'
      ? `${frame.path}[${frame.index}]`
      : joinKey(frame.path, frame.pendingKey ?? '');
  };
  const afterValue = () => {
    const frame = top();
    if (!frame) return;
    if (frame.kind === 'array') frame.index += 1;
    else frame.pendingKey = null;
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === ':' || ch === ',') {
      if (ch === ',' && top()?.kind === 'object') top().expectKey = true;
      i += 1;
      continue;
    }
    if (ch === '{' || ch === '[') {
      stack.push({
        kind: ch === '{' ? 'object' : 'array',
        path: valuePath(),
        keys: new Set(),
        index: 0,
        pendingKey: null,
        expectKey: ch === '{',
      });
      i += 1;
      continue;
    }
    if (ch === '}' || ch === ']') {
      stack.pop();
      afterValue();
      i += 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') {
        if (text[j] === '\\') j += 1;
        j += 1;
      }
      const raw = text.slice(i, j + 1);
      const frame = top();
      if (frame?.kind === 'object' && frame.expectKey) {
        let key = raw.slice(1, -1);
        try {
          key = JSON.parse(raw) as string;
        } catch {
          // Invalid JSON is JSON.parse's error to report, not the scanner's.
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
    // Number / true / false / null literal.
    while (i < text.length && !' \n\r\t,}]'.includes(text[i])) i += 1;
    afterValue();
  }
  return duplicates;
}

/** JSON.parse that refuses duplicate object keys instead of last-wins. */
export function parseJsonStrict(rawText: string | Uint8Array): unknown {
  const text = typeof rawText === 'string' ? stripUtf8Bom(rawText) : decodeAuthoredText(rawText);
  const parsed: unknown = JSON.parse(text);
  const duplicates = findDuplicateJsonKeys(text);
  if (duplicates.length > 0) {
    const first = duplicates[0];
    const more = duplicates.length > 1 ? ` (외 ${duplicates.length - 1}건)` : '';
    throw new Error(
      `중복된 JSON 키 "${first.key}" (${first.path})${more} — 뒤 값이 앞 값을 조용히 덮어쓰므로 어느 쪽을 쓸지 파일에서 하나로 정하세요`
    );
  }
  return parsed;
}
