import type { FormatInfo } from "./types.js";

const list: FormatInfo[] = [
  // Images
  { id: "png", mime: "image/png", category: "image", extensions: ["png"], altMimes: ["image/x-png", "image/apng"] },
  { id: "jpg", mime: "image/jpeg", category: "image", extensions: ["jpg", "jpeg", "jpe", "jfif"], altMimes: ["image/jpg", "image/pjpeg"] },
  { id: "gif", mime: "image/gif", category: "image", extensions: ["gif"] },
  { id: "webp", mime: "image/webp", category: "image", extensions: ["webp"] },
  { id: "bmp", mime: "image/bmp", category: "image", extensions: ["bmp", "dib"], altMimes: ["image/x-bmp", "image/x-ms-bmp"] },
  { id: "ico", mime: "image/x-icon", category: "image", extensions: ["ico"], altMimes: ["image/vnd.microsoft.icon"] },
  { id: "tiff", mime: "image/tiff", category: "image", extensions: ["tif", "tiff"] },
  { id: "avif", mime: "image/avif", category: "image", extensions: ["avif"] },
  { id: "heic", mime: "image/heic", category: "image", extensions: ["heic", "heif"], altMimes: ["image/heif", "image/heic-sequence", "image/heif-sequence"] },
  { id: "jxl", mime: "image/jxl", category: "image", extensions: ["jxl"] },
  { id: "psd", mime: "image/vnd.adobe.photoshop", category: "image", extensions: ["psd"], altMimes: ["image/x-photoshop", "application/x-photoshop"] },
  { id: "svg", mime: "image/svg+xml", category: "image", extensions: ["svg", "svgz"], danger: "svg" },

  // Documents
  { id: "pdf", mime: "application/pdf", category: "document", extensions: ["pdf"], altMimes: ["application/x-pdf"] },
  { id: "rtf", mime: "application/rtf", category: "document", extensions: ["rtf"], altMimes: ["text/rtf"] },
  { id: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", category: "document", extensions: ["docx"] },
  { id: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", category: "document", extensions: ["xlsx"] },
  { id: "pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", category: "document", extensions: ["pptx"] },
  { id: "odt", mime: "application/vnd.oasis.opendocument.text", category: "document", extensions: ["odt"] },
  { id: "ods", mime: "application/vnd.oasis.opendocument.spreadsheet", category: "document", extensions: ["ods"] },
  { id: "odp", mime: "application/vnd.oasis.opendocument.presentation", category: "document", extensions: ["odp"] },
  { id: "epub", mime: "application/epub+zip", category: "document", extensions: ["epub"] },
  {
    id: "cfb",
    mime: "application/x-cfb",
    category: "document",
    extensions: ["doc", "xls", "ppt", "msg", "msi"],
    altMimes: ["application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint", "application/vnd.ms-outlook", "application/x-msi", "application/x-ole-storage"],
    strictId: true,
  },

  // Text-based
  { id: "html", mime: "text/html", category: "text", extensions: ["html", "htm", "xhtml", "shtml"], altMimes: ["application/xhtml+xml"], danger: "html" },
  { id: "xml", mime: "application/xml", category: "text", extensions: ["xml", "xsd", "xsl", "rss", "atom", "plist"], altMimes: ["text/xml"] },
  {
    id: "txt",
    mime: "text/plain",
    category: "text",
    extensions: ["txt", "csv", "tsv", "md", "markdown", "log", "json", "yaml", "yml", "ini", "toml", "srt", "vtt"],
    altMimes: ["text/csv", "text/tab-separated-values", "text/markdown", "text/x-markdown", "application/json", "text/json", "application/x-yaml", "text/yaml", "text/vtt", "application/x-subrip", "application/vnd.ms-excel"],
  },
  { id: "script", mime: "text/x-shellscript", category: "executable", extensions: ["sh", "bash", "zsh", "py", "pl", "rb", "php"], altMimes: ["application/x-sh", "text/x-python", "text/x-perl"], danger: "script" },

  // Archives
  { id: "zip", mime: "application/zip", category: "archive", extensions: ["zip"], altMimes: ["application/x-zip-compressed", "application/x-zip", "multipart/x-zip"] },
  { id: "gzip", mime: "application/gzip", category: "archive", extensions: ["gz", "tgz", "gzip"], altMimes: ["application/x-gzip", "application/x-gtar"] },
  { id: "7z", mime: "application/x-7z-compressed", category: "archive", extensions: ["7z"] },
  { id: "rar", mime: "application/vnd.rar", category: "archive", extensions: ["rar"], altMimes: ["application/x-rar-compressed", "application/x-rar"] },
  { id: "tar", mime: "application/x-tar", category: "archive", extensions: ["tar"] },
  { id: "bz2", mime: "application/x-bzip2", category: "archive", extensions: ["bz2", "tbz2"] },
  { id: "xz", mime: "application/x-xz", category: "archive", extensions: ["xz", "txz"] },
  { id: "zst", mime: "application/zstd", category: "archive", extensions: ["zst"] },

  // Audio
  { id: "mp3", mime: "audio/mpeg", category: "audio", extensions: ["mp3"], altMimes: ["audio/mp3", "audio/x-mpeg", "audio/mpeg3"] },
  { id: "wav", mime: "audio/wav", category: "audio", extensions: ["wav"], altMimes: ["audio/x-wav", "audio/wave", "audio/vnd.wave"] },
  { id: "ogg", mime: "audio/ogg", category: "audio", extensions: ["ogg", "oga", "opus", "ogv"], altMimes: ["video/ogg", "application/ogg", "audio/opus"] },
  { id: "flac", mime: "audio/flac", category: "audio", extensions: ["flac"], altMimes: ["audio/x-flac"] },
  { id: "m4a", mime: "audio/mp4", category: "audio", extensions: ["m4a", "m4b"], altMimes: ["audio/x-m4a", "audio/m4a"] },

  // Video
  { id: "mp4", mime: "video/mp4", category: "video", extensions: ["mp4", "m4v"], altMimes: ["video/x-m4v", "application/mp4"] },
  { id: "mov", mime: "video/quicktime", category: "video", extensions: ["mov", "qt"] },
  { id: "3gp", mime: "video/3gpp", category: "video", extensions: ["3gp", "3g2"], altMimes: ["video/3gpp2", "audio/3gpp"] },
  { id: "webm", mime: "video/webm", category: "video", extensions: ["webm"], altMimes: ["audio/webm"] },
  { id: "mkv", mime: "video/x-matroska", category: "video", extensions: ["mkv", "mka"], altMimes: ["audio/x-matroska"] },
  { id: "avi", mime: "video/x-msvideo", category: "video", extensions: ["avi"], altMimes: ["video/avi", "video/msvideo"] },

  // Fonts
  { id: "woff", mime: "font/woff", category: "font", extensions: ["woff"], altMimes: ["application/font-woff"] },
  { id: "woff2", mime: "font/woff2", category: "font", extensions: ["woff2"] },
  { id: "ttf", mime: "font/ttf", category: "font", extensions: ["ttf"], altMimes: ["application/x-font-ttf", "application/font-sfnt"] },
  { id: "otf", mime: "font/otf", category: "font", extensions: ["otf"], altMimes: ["application/x-font-opentype", "application/font-sfnt"] },

  // Data
  { id: "sqlite", mime: "application/vnd.sqlite3", category: "data", extensions: ["sqlite", "sqlite3", "db"], altMimes: ["application/x-sqlite3"] },

  // Executables
  { id: "exe", mime: "application/vnd.microsoft.portable-executable", category: "executable", extensions: ["exe", "dll", "sys", "scr", "com", "efi"], altMimes: ["application/x-msdownload", "application/x-dosexec", "application/x-msdos-program"], danger: "executable" },
  { id: "elf", mime: "application/x-elf", category: "executable", extensions: ["elf", "so", "o", "bin"], altMimes: ["application/x-executable", "application/x-sharedlib"], danger: "executable" },
  { id: "macho", mime: "application/x-mach-binary", category: "executable", extensions: ["dylib", "bundle"], danger: "executable" },
  { id: "wasm", mime: "application/wasm", category: "executable", extensions: ["wasm"], danger: "executable" },
  { id: "class", mime: "application/java-vm", category: "executable", extensions: ["class"], altMimes: ["application/x-java-class"], danger: "executable" },
  { id: "jar", mime: "application/java-archive", category: "executable", extensions: ["jar", "war", "ear"], altMimes: ["application/x-java-archive"], danger: "executable" },
  { id: "apk", mime: "application/vnd.android.package-archive", category: "executable", extensions: ["apk"], danger: "executable" },
  { id: "dex", mime: "application/vnd.android.dex", category: "executable", extensions: ["dex"], danger: "executable" },
  { id: "lnk", mime: "application/x-ms-shortcut", category: "executable", extensions: ["lnk"], danger: "executable" },
];

/** Every format upload-magic can detect, keyed by id. */
export const formats: Readonly<Record<string, FormatInfo>> = Object.freeze(
  Object.fromEntries(list.map((f) => [f.id, Object.freeze(f)]))
);

/** Look up a format by id. */
export function getFormat(id: string): FormatInfo | undefined {
  return formats[id.toLowerCase()];
}

/** Map of extension → format id, skipping formats marked `strictId`. */
const extensionIndex: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  for (const f of list) {
    if (f.strictId) continue;
    for (const ext of f.extensions) {
      if (!map.has(ext)) map.set(ext, f.id);
    }
  }
  return map;
})();

/** Resolve an allowlist entry that is a format id or extension to a format id. */
export function resolveFormatId(entry: string): string | undefined {
  const key = entry.toLowerCase().replace(/^\./, "");
  if (formats[key]) return key;
  return extensionIndex.get(key);
}

/**
 * Extensions that are dangerous to store or serve, whatever the file contains:
 * server-side scripts, client-side scripts, executables and active web content.
 */
export const DANGEROUS_EXTENSIONS: ReadonlySet<string> = new Set([
  // Windows executables and scripts
  "exe", "dll", "com", "scr", "pif", "cpl", "msi", "msp", "bat", "cmd", "ps1", "psm1",
  "vbs", "vbe", "js", "jse", "mjs", "cjs", "wsf", "wsh", "hta", "reg", "lnk", "url", "inf", "gadget",
  // Cross-platform executables and packages
  "jar", "war", "ear", "class", "apk", "app", "dmg", "pkg", "deb", "rpm", "elf", "so", "dylib", "wasm",
  // Server-side scripts
  "php", "php3", "php4", "php5", "php7", "php8", "phtml", "phar", "pht", "phps",
  "asp", "aspx", "asa", "asax", "ascx", "ashx", "asmx", "jsp", "jspx", "jsf", "cfm", "cfc",
  "cgi", "pl", "py", "pyc", "rb", "sh", "bash", "zsh", "ksh", "csh",
  // Server config that changes how other files run
  "htaccess", "htpasswd", "config",
  // Active web content
  "html", "htm", "xhtml", "shtml", "shtm", "stm", "svg", "svgz", "xht", "mht", "mhtml", "xsl", "xslt",
]);

/** Ready-made allowlists. SVG and HTML are never included: allow them by id. */
export const presets: Readonly<Record<string, readonly string[]>> = Object.freeze({
  images: ["png", "jpg", "gif", "webp", "avif", "heic", "bmp", "tiff", "ico", "jxl"],
  documents: ["pdf", "docx", "xlsx", "pptx", "odt", "ods", "odp", "rtf", "txt", "epub"],
  audio: ["mp3", "wav", "ogg", "flac", "m4a"],
  video: ["mp4", "mov", "webm", "mkv", "avi", "3gp"],
  media: ["mp3", "wav", "ogg", "flac", "m4a", "mp4", "mov", "webm", "mkv", "avi", "3gp"],
  archives: ["zip", "gzip", "7z", "rar", "tar", "bz2", "xz", "zst"],
  fonts: ["woff", "woff2", "ttf", "otf"],
});
