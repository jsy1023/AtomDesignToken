// Shape validation for studio POST payloads. Handlers used to coerce
// shape-wrong fields silently (non-array `files` scanned the whole project,
// non-array `specs` imported nothing behind success:true) or crash with a
// generic TypeError. Each validator returns an error naming the field, or
// null when the payload is usable. Absent fields stay absent (defaults in
// the handlers apply); only present-but-wrong shapes are rejected.

type Body = Record<string, unknown>;

const isRecord = (v: unknown): v is Body =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function checkString(body: Body, field: string): string | null {
  return body[field] !== undefined && typeof body[field] !== 'string'
    ? `${field} must be a string.`
    : null;
}

function checkBoolean(body: Body, field: string): string | null {
  return body[field] !== undefined && typeof body[field] !== 'boolean'
    ? `${field} must be a boolean.`
    : null;
}

function checkStringArray(body: Body, field: string): string | null {
  if (body[field] === undefined) return null;
  if (!Array.isArray(body[field]) || body[field].some((x) => typeof x !== 'string')) {
    return `${field} must be an array of strings.`;
  }
  return null;
}

/** Array of { name?, content } snippets (analyze files, import sourceSnippets). */
function checkSnippets(body: Body, field: string): string | null {
  if (body[field] === undefined) return null;
  const bad =
    !Array.isArray(body[field]) ||
    body[field].some(
      (x) =>
        !isRecord(x) ||
        typeof x.content !== 'string' ||
        (x.name !== undefined && typeof x.name !== 'string')
    );
  return bad ? `${field} must be an array of { name, content } string pairs.` : null;
}

function checkCustomReplacements(body: Body): string | null {
  const v = body.customReplacements;
  if (v === undefined) return null;
  if (!isRecord(v) || Object.values(v).some((x) => typeof x !== 'string')) {
    return 'customReplacements must be an object mapping strings to strings.';
  }
  return null;
}

export function validateAnalyzePayload(body: unknown): string | null {
  if (!isRecord(body)) return 'Request body must be a JSON object with files or targetPath.';
  return checkString(body, 'targetPath') ?? checkSnippets(body, 'files');
}

export function validateTokenizePayload(body: unknown): string | null {
  if (!isRecord(body)) return 'Request body must be a JSON object with content.';
  return checkCustomReplacements(body);
}

export function validateImportPayload(body: unknown): string | null {
  if (!isRecord(body)) return 'Request body must be a JSON object.';
  if (
    body.specs !== undefined &&
    (!Array.isArray(body.specs) || body.specs.some((x) => !isRecord(x)))
  ) {
    return 'specs must be an array of component spec objects.';
  }
  return (
    checkString(body, 'themeName') ??
    checkString(body, 'brandColor') ??
    checkString(body, 'targetPath') ??
    checkBoolean(body, 'registerToStudio') ??
    checkBoolean(body, 'applyToSourceFiles') ??
    checkStringArray(body, 'targetFiles') ??
    checkSnippets(body, 'sourceSnippets') ??
    checkCustomReplacements(body)
  );
}
