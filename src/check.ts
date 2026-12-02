import { toBytes } from "./bytes.js";
import { detect, HEAD_SIZE } from "./detect.js";
import {
  DANGEROUS_EXTENSIONS,
  formats,
  presets,
  resolveFormatId,
} from "./formats.js";
import type {
  BytesInput,
  CheckOptions,
  CheckResult,
  DetectedType,
  Reason,
  Risk,
} from "./types.js";

/** Order in which failed checks are reported as the main `reason`. */
const REASON_ORDER: readonly Reason[] = [
  "empty",
  "too-large",
  "invalid-filename",
  "dangerous-extension",
  "unknown-type",
  "type-not-allowed",
  "dangerous-type",
  "extension-mismatch",
  "mime-mismatch",
];

const GENERIC_MIMES = new Set(["", "application/octet-stream", "binary/octet-stream", "application/unknown"]);

/** Every extension known to belong to some format, for mismatch checks on text files. */
const KNOWN_EXTENSIONS: ReadonlySet<string> = new Set(
  Object.values(formats).flatMap((f) => [...f.extensions])
);

/**
 * Check whether an uploaded file is what it claims to be and safe to accept.
 *
 * @example
 * const result = checkUpload(bytes, {
 *   allow: ["images", "pdf"],
 *   filename: "avatar.png",
 *   declaredMime: "image/png",
 *   maxSize: 5_000_000,
 * });
 * if (!result.ok) throw new Error(result.message);
 */
export function checkUpload(input: BytesInput, options: CheckOptions = {}): CheckResult {
  const bytes = toBytes(input);
  const allowed = options.allow ? resolveAllowList(options.allow) : undefined;
  const failed = new Set<Reason>();
  const risks = new Set<Risk>();

  const size = options.size ?? bytes.length;
  if (bytes.length === 0 || size === 0) failed.add("empty");
  if (options.maxSize !== undefined && size > options.maxSize) failed.add("too-large");

  const detected = bytes.length > 0 ? detect(bytes) : undefined;
  const format = detected ? formats[detected.ext] : undefined;
  const typeAllowed = detected !== undefined && allowed !== undefined && allowed.has(detected.ext);

  // --- Real type ---
  if (format?.danger) risks.add(format.danger);
  if (!detected && bytes.length > 0) {
    risks.add("unknown-type");
    const allowUnknown = options.allowUnknown ?? allowed === undefined;
    if (!allowUnknown) failed.add("unknown-type");
  }
  if (detected && allowed && !typeAllowed) failed.add("type-not-allowed");
  if (format?.danger && !typeAllowed) failed.add("dangerous-type");

  // --- Filename ---
  if (options.filename !== undefined) {
    const name = parseFilename(options.filename);
    if (!name.valid) {
      risks.add("invalid-filename");
      failed.add("invalid-filename");
    }
    for (const ext of name.extensions) {
      if (!DANGEROUS_EXTENSIONS.has(ext)) continue;
      // A dangerous extension is fine only when the file really is that
      // dangerous type and it was explicitly allowed (an allowed SVG named
      // "logo.svg"). A harmless type never excuses one: an allowed legacy
      // Office file named "setup.msi" is still blocked.
      const matchesAllowedType =
        typeAllowed && format!.danger !== undefined && format!.extensions.includes(ext);
      if (!matchesAllowedType) {
        risks.add("dangerous-extension");
        failed.add("dangerous-extension");
      }
    }
    if (detected && name.last && isExtensionMismatch(name.last, detected)) {
      risks.add("extension-mismatch");
      if (!options.allowExtensionMismatch) failed.add("extension-mismatch");
    }
  }

  // --- Declared MIME type ---
  if (options.declaredMime !== undefined && detected) {
    const declared = normaliseMime(options.declaredMime);
    if (!GENERIC_MIMES.has(declared) && !mimeMatches(declared, detected)) {
      risks.add("mime-mismatch");
      if (!options.allowMimeMismatch) failed.add("mime-mismatch");
    }
  }

  const reason = REASON_ORDER.find((r) => failed.has(r));
  const result: CheckResult = { ok: reason === undefined, detected, risks: [...risks] };
  if (reason) {
    result.reason = reason;
    result.message = describe(reason, detected, options, size);
  }
  return result;
}

/** Like `detect()`, for a `Blob` or `File`. Reads only the start of the file. */
export async function detectFile(file: Blob): Promise<DetectedType | undefined> {
  return detect(new Uint8Array(await file.slice(0, HEAD_SIZE).arrayBuffer()));
}

/**
 * Like `checkUpload()`, for a `Blob` or `File`. Uses the file's name, type
 * and size automatically unless you pass them in `options`.
 * Reads only the start of the file.
 */
export async function checkFile(file: Blob, options: CheckOptions = {}): Promise<CheckResult> {
  const head = new Uint8Array(await file.slice(0, HEAD_SIZE).arrayBuffer());
  const name = (file as Partial<File>).name;
  return checkUpload(head, {
    ...(typeof name === "string" && name !== "" ? { filename: name } : {}),
    ...(file.type ? { declaredMime: file.type } : {}),
    size: file.size,
    ...options,
  });
}

/** Expand presets and extensions in an allowlist into format ids. */
export function resolveAllowList(allow: readonly string[]): Set<string> {
  const ids = new Set<string>();
  for (const entry of allow) {
    const key = entry.toLowerCase().trim();
    const preset = presets[key];
    if (preset) {
      preset.forEach((id) => ids.add(id));
      continue;
    }
    const id = resolveFormatId(key);
    if (!id) {
      throw new TypeError(
        `upload-magic: unknown format or preset "${entry}" in allow. ` +
          `Use a format id like "png", an extension like "jpeg", or a preset: ${Object.keys(presets).join(", ")}.`
      );
    }
    ids.add(id);
  }
  return ids;
}

interface ParsedName {
  valid: boolean;
  /** Every extension in the name, lowercase: "a.php.jpg" → ["php", "jpg"]. */
  extensions: string[];
  last: string | undefined;
}

function parseFilename(raw: string): ParsedName {
  // Control characters (including NUL, used in "shell.php\0.jpg" tricks)
  // make the name unsafe however it is stored.
  // eslint-disable-next-line no-control-regex
  const valid = !/[\u0000-\u001f\u007f]/.test(raw);
  // Keep only the base name, then drop trailing dots and spaces, which
  // Windows ignores ("shell.php." is saved as "shell.php").
  const base = (raw.split(/[\\/]/).pop() ?? "").replace(/[. ]+$/, "");
  const parts = base.split(".");
  const extensions = parts.slice(1).map((p) => p.trim().toLowerCase()).filter(Boolean);
  return { valid, extensions, last: extensions[extensions.length - 1] };
}

function isExtensionMismatch(ext: string, detected: DetectedType): boolean {
  const format = formats[detected.ext]!;
  if (format.extensions.includes(ext)) return false;
  // Plain text can live in files with any extension we don't know about
  // (".c", ".jsx", ".env"...). It is a mismatch only when the extension
  // belongs to another known format, such as text named "photo.png".
  if (detected.ext === "txt") return KNOWN_EXTENSIONS.has(ext);
  return true;
}

function normaliseMime(mime: string): string {
  return (mime.split(";")[0] ?? "").trim().toLowerCase();
}

function mimeMatches(declared: string, detected: DetectedType): boolean {
  const format = formats[detected.ext]!;
  if (declared === format.mime || format.altMimes?.includes(declared)) return true;
  if (detected.ext === "txt" && declared.startsWith("text/")) {
    // Any text/* label is consistent with plain text, except types a
    // browser would render as active content.
    return declared !== "text/html" && declared !== "text/javascript" && declared !== "text/xml";
  }
  if (detected.ext === "xml" && (declared.endsWith("+xml") || declared.endsWith("/xml"))) {
    return declared !== "image/svg+xml" && declared !== "application/xhtml+xml";
  }
  return false;
}

function describe(
  reason: Reason,
  detected: DetectedType | undefined,
  options: CheckOptions,
  size: number
): string {
  const real = detected ? `${detected.ext} (${detected.mime})` : "unknown";
  switch (reason) {
    case "empty":
      return "The file is empty.";
    case "too-large":
      return `The file is ${size} bytes, over the ${options.maxSize}-byte limit.`;
    case "invalid-filename":
      return "The filename contains control characters.";
    case "dangerous-extension":
      return `The filename "${options.filename}" has an extension that can run code or render as a web page.`;
    case "unknown-type":
      return "The file type could not be recognised.";
    case "type-not-allowed":
      return `The file is ${real}, which is not an allowed type.`;
    case "dangerous-type":
      return `The file is ${real}, which can run code or render as a web page. Allow it explicitly to accept it.`;
    case "extension-mismatch":
      return `The filename "${options.filename}" does not match the real type: ${real}.`;
    case "mime-mismatch":
      return `The declared type "${options.declaredMime}" does not match the real type: ${real}.`;
  }
}
