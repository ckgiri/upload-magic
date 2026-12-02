import {
  hasAscii,
  hasBytes,
  indexOfBytes,
  readAscii,
  toBytes,
  u16le,
  u32be,
  u32le,
} from "./bytes.js";
import { formats } from "./formats.js";
import type { BytesInput, DetectedType } from "./types.js";

/** How many bytes `detectFile()` / `checkFile()` read from the start of a file. */
export const HEAD_SIZE = 65536;

/**
 * Detect a file's real type from its bytes.
 *
 * Pass at least the first 4 KB; pass up to 64 KB so Office and other
 * ZIP-based formats can be told apart. Returns `undefined` when the type
 * is not recognised.
 */
export function detect(input: BytesInput): DetectedType | undefined {
  const b = toBytes(input);
  if (b.length === 0) return undefined;
  const id = detectId(b);
  if (!id) return undefined;
  const f = formats[id]!;
  return { ext: f.id, mime: f.mime, category: f.category };
}

function detectId(b: Uint8Array): string | undefined {
  // --- Images ---
  if (hasBytes(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (hasBytes(b, [0xff, 0xd8, 0xff])) return "jpg";
  if (hasAscii(b, "GIF87a") || hasAscii(b, "GIF89a")) return "gif";
  if (hasAscii(b, "RIFF") && b.length >= 12) {
    if (hasAscii(b, "WEBP", 8)) return "webp";
    if (hasAscii(b, "WAVE", 8)) return "wav";
    if (hasAscii(b, "AVI ", 8)) return "avi";
  }
  if (hasAscii(b, "ftyp", 4)) {
    const iso = classifyFtyp(b);
    if (iso) return iso;
  }
  if (hasBytes(b, [0x49, 0x49, 0x2a, 0x00]) || hasBytes(b, [0x4d, 0x4d, 0x00, 0x2a])) return "tiff";
  if (isBmp(b)) return "bmp";
  if (isIco(b)) return "ico";
  if (hasAscii(b, "8BPS") && (b[4] ?? 1) === 0 && ((b[5] ?? 0) === 1 || (b[5] ?? 0) === 2)) return "psd";
  if (hasBytes(b, [0xff, 0x0a]) || hasBytes(b, [0x00, 0x00, 0x00, 0x0c, 0x4a, 0x58, 0x4c, 0x20, 0x0d, 0x0a, 0x87, 0x0a])) return "jxl";

  // --- Documents ---
  if (hasAscii(b, "%PDF-")) return "pdf";
  if (hasAscii(b, "{\\rtf")) return "rtf";
  if (hasBytes(b, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return "cfb";

  // --- ZIP and ZIP-based formats ---
  if (hasBytes(b, [0x50, 0x4b, 0x03, 0x04])) return classifyZip(b);
  if (hasBytes(b, [0x50, 0x4b, 0x05, 0x06]) || hasBytes(b, [0x50, 0x4b, 0x07, 0x08])) return "zip";

  // --- Other archives ---
  if (hasBytes(b, [0x1f, 0x8b, 0x08])) return "gzip";
  if (hasBytes(b, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return "7z";
  if (hasAscii(b, "Rar!\x1a\x07")) return "rar";
  if (hasAscii(b, "BZh") && (b[3] ?? 0) >= 0x31 && (b[3] ?? 0) <= 0x39) return "bz2";
  if (hasBytes(b, [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00])) return "xz";
  if (hasBytes(b, [0x28, 0xb5, 0x2f, 0xfd])) return "zst";
  if (hasAscii(b, "ustar", 257)) return "tar";

  // --- Audio / video ---
  if (hasAscii(b, "ID3") && (b[3] ?? 0) >= 2 && (b[3] ?? 0) <= 4 && (b[4] ?? 0xff) !== 0xff) return "mp3";
  if (hasAscii(b, "OggS") && b[4] === 0) return "ogg";
  if (hasAscii(b, "fLaC")) return "flac";
  if (hasBytes(b, [0x1a, 0x45, 0xdf, 0xa3])) {
    return readAscii(b, 0, 64).includes("webm") ? "webm" : "mkv";
  }

  // --- Fonts ---
  if (hasAscii(b, "wOFF")) return "woff";
  if (hasAscii(b, "wOF2")) return "woff2";
  if (hasBytes(b, [0x00, 0x01, 0x00, 0x00, 0x00]) || hasAscii(b, "true\x00")) return "ttf";
  if (hasAscii(b, "OTTO") && b[4] === 0) return "otf";

  // --- Data ---
  if (hasAscii(b, "SQLite format 3\x00")) return "sqlite";

  // --- Executables ---
  if (hasBytes(b, [0x7f, 0x45, 0x4c, 0x46])) return "elf";
  if (
    hasBytes(b, [0xfe, 0xed, 0xfa, 0xce]) ||
    hasBytes(b, [0xfe, 0xed, 0xfa, 0xcf]) ||
    hasBytes(b, [0xce, 0xfa, 0xed, 0xfe]) ||
    hasBytes(b, [0xcf, 0xfa, 0xed, 0xfe]) ||
    hasBytes(b, [0xca, 0xfe, 0xba, 0xbf])
  ) {
    return "macho";
  }
  if (hasBytes(b, [0xca, 0xfe, 0xba, 0xbe]) && b.length >= 8) {
    // Shared by Java classes and universal Mach-O binaries. A Mach-O fat
    // header stores a small architecture count here; a class file stores
    // its version, which is 45 or higher.
    return u32be(b, 4) < 45 ? "macho" : "class";
  }
  if (hasBytes(b, [0x00, 0x61, 0x73, 0x6d])) return "wasm";
  if (hasAscii(b, "dex\n") && /^\d{3}$/.test(readAscii(b, 4, 3))) return "dex";
  if (hasBytes(b, [0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00])) return "lnk";
  if (hasAscii(b, "MZ") && !looksLikeText(b.subarray(0, 64))) return "exe";

  // --- MP3 without an ID3 tag (raw MPEG audio frame) ---
  if (isMpegAudioFrame(b)) return "mp3";

  // --- Text-based formats ---
  return classifyText(b);
}

function isBmp(b: Uint8Array): boolean {
  if (!hasAscii(b, "BM") || b.length < 18) return false;
  // Reserved fields are zero, and the info header has a known size.
  if (u32le(b, 6) !== 0) return false;
  return [12, 40, 52, 56, 64, 108, 124].includes(u32le(b, 14));
}

function isIco(b: Uint8Array): boolean {
  if (!hasBytes(b, [0x00, 0x00, 0x01, 0x00]) || b.length < 22) return false;
  const count = u16le(b, 4);
  // At least one image, and the first entry's reserved byte is zero.
  return count > 0 && count < 256 && b[9] === 0;
}

function isMpegAudioFrame(b: Uint8Array): boolean {
  if (b.length < 4 || b[0] !== 0xff) return false;
  const b1 = b[1]!;
  if ((b1 & 0xe0) !== 0xe0) return false;
  const version = (b1 >> 3) & 0x03; // 01 is reserved
  const layer = (b1 >> 1) & 0x03; // 00 is reserved (and used by AAC ADTS)
  const bitrate = (b[2]! >> 4) & 0x0f; // 1111 is invalid
  return version !== 1 && layer !== 0 && bitrate !== 0x0f;
}

/** Classify ISO base media files (MP4, MOV, HEIC, AVIF, ...) by brand. */
function classifyFtyp(b: Uint8Array): string | undefined {
  const boxSize = u32be(b, 0);
  if (boxSize < 16) return undefined;
  const major = readAscii(b, 8, 4);
  const compatible: string[] = [];
  const end = Math.min(boxSize, b.length, 256);
  for (let o = 16; o + 4 <= end; o += 4) compatible.push(readAscii(b, o, 4));
  const brands = [major, ...compatible];

  if (brands.includes("avif") || brands.includes("avis")) return "avif";
  if (["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].includes(major)) return "heic";
  if (major === "qt  ") return "mov";
  if (["M4A ", "M4B ", "F4A ", "F4B "].includes(major)) return "m4a";
  if (major.startsWith("3gp") || major.startsWith("3g2")) return "3gp";
  if (major === "crx ") return undefined; // Canon RAW, not a video
  return "mp4";
}

/** Read the names of the first entries in a ZIP file from its local headers. */
export function zipEntryNames(b: Uint8Array, maxEntries = 64): string[] {
  const names: string[] = [];
  let offset = 0;
  while (names.length < maxEntries && offset >= 0 && offset + 30 <= b.length) {
    if (!hasBytes(b, [0x50, 0x4b, 0x03, 0x04], offset)) {
      offset = indexOfBytes(b, [0x50, 0x4b, 0x03, 0x04], offset + 1);
      continue;
    }
    const flags = u16le(b, offset + 6);
    const compressedSize = u32le(b, offset + 18);
    const nameLength = u16le(b, offset + 26);
    const extraLength = u16le(b, offset + 28);
    const nameStart = offset + 30;
    if (nameStart + nameLength > b.length) break;
    names.push(readAscii(b, nameStart, nameLength));

    const dataStart = nameStart + nameLength + extraLength;
    const sizeKnown = (flags & 0x08) === 0 && compressedSize !== 0xffffffff;
    offset = sizeKnown
      ? dataStart + compressedSize
      : indexOfBytes(b, [0x50, 0x4b, 0x03, 0x04], dataStart);
  }
  return names;
}

function classifyZip(b: Uint8Array): string {
  // ODF and EPUB store their MIME type uncompressed as the first entry.
  const nameLength = u16le(b, 26);
  if (readAscii(b, 30, nameLength) === "mimetype") {
    const dataStart = 30 + nameLength + u16le(b, 28);
    const mimetype = readAscii(b, dataStart, Math.min(u32le(b, 18), 100));
    if (mimetype === "application/epub+zip") return "epub";
    if (mimetype === "application/vnd.oasis.opendocument.text") return "odt";
    if (mimetype === "application/vnd.oasis.opendocument.spreadsheet") return "ods";
    if (mimetype === "application/vnd.oasis.opendocument.presentation") return "odp";
  }

  const names = zipEntryNames(b);
  const has = (test: (n: string) => boolean) => names.some(test);

  if (has((n) => n === "AndroidManifest.xml" || n === "classes.dex")) return "apk";
  if (has((n) => n === "META-INF/MANIFEST.MF" || n.endsWith(".class"))) return "jar";
  if (has((n) => n.startsWith("word/"))) return "docx";
  if (has((n) => n.startsWith("xl/"))) return "xlsx";
  if (has((n) => n.startsWith("ppt/"))) return "pptx";
  return "zip";
}

/** True when the sample has no NUL bytes and almost no control characters. */
export function looksLikeText(sample: Uint8Array): boolean {
  if (sample.length === 0) return false;
  let control = 0;
  for (let i = 0; i < sample.length; i++) {
    const c = sample[i]!;
    if (c === 0) return false;
    // Allow tab, LF, FF, CR and ESC.
    if (c < 0x20 && c !== 9 && c !== 10 && c !== 12 && c !== 13 && c !== 27) control++;
  }
  return control / sample.length < 0.01;
}

/**
 * Tags that make browsers treat unlabelled content as HTML, from the
 * WHATWG MIME Sniffing Standard ("identifying a resource with an unknown
 * MIME type"). Each must be followed by a space or ">".
 */
const HTML_SNIFF_TAGS = [
  "<!doctype html", "<html", "<head", "<script", "<iframe", "<h1", "<div",
  "<font", "<table", "<a", "<style", "<title", "<b", "<body", "<br", "<p", "<!--",
];

function classifyText(b: Uint8Array): string | undefined {
  const sample = b.subarray(0, 4096);
  let start = 0;
  if (hasBytes(sample, [0xef, 0xbb, 0xbf])) start = 3; // UTF-8 BOM
  if (!looksLikeText(sample.subarray(start))) return undefined;

  const text = readAscii(sample, start, sample.length - start);
  const trimmed = text.replace(/^[\t\n\f\r ]+/, "");
  const lower = trimmed.toLowerCase();

  if (trimmed.startsWith("#!")) return "script";

  if (lower.startsWith("<?xml")) {
    if (/<svg[\s>]/.test(lower)) return "svg";
    if (lower.includes("<html") || lower.includes("<!doctype html")) return "html";
    return "xml";
  }
  if (/^<svg[\s>]/.test(lower) || lower.startsWith("<!doctype svg")) return "svg";

  for (const tag of HTML_SNIFF_TAGS) {
    if (lower.startsWith(tag)) {
      const next = lower.charAt(tag.length);
      if (next === " " || next === ">" || next === "\t" || next === "\n" || next === "\r" || next === "\f") {
        return "html";
      }
    }
  }
  return "txt";
}
