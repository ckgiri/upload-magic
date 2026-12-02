/** Broad family a detected format belongs to. */
export type Category =
  | "image"
  | "document"
  | "archive"
  | "audio"
  | "video"
  | "font"
  | "executable"
  | "text"
  | "data";

/** Why a format is risky to accept or serve. */
export type DangerTag = "executable" | "script" | "html" | "svg";

export interface FormatInfo {
  /** Canonical id, e.g. "png", "docx", "exe". Used in allowlists. */
  id: string;
  /** Primary MIME type. */
  mime: string;
  category: Category;
  /** File extensions that legitimately hold this format (lowercase, no dot). */
  extensions: readonly string[];
  /** Other MIME types browsers and clients commonly send for this format. */
  altMimes?: readonly string[];
  /** Set when accepting or serving this format is risky. */
  danger?: DangerTag;
  /**
   * When true, extensions of this format do not resolve to it in allowlists.
   * Used for containers that cannot be told apart safely (legacy OLE files
   * can be .doc or .msi), so you must allow them by id.
   */
  strictId?: boolean;
}

/** Result of `detect()`. */
export interface DetectedType {
  /** Canonical format id, e.g. "png". */
  ext: string;
  mime: string;
  category: Category;
}

/** Anything `detect()` and `checkUpload()` accept as file contents. */
export type BytesInput = Uint8Array | ArrayBufferLike | ArrayBufferView;

export type Risk =
  | DangerTag
  | "extension-mismatch"
  | "mime-mismatch"
  | "dangerous-extension"
  | "invalid-filename"
  | "unknown-type";

export type Reason =
  | "empty"
  | "too-large"
  | "invalid-filename"
  | "unknown-type"
  | "type-not-allowed"
  | "dangerous-type"
  | "dangerous-extension"
  | "extension-mismatch"
  | "mime-mismatch";

export interface CheckOptions {
  /**
   * Formats to accept: format ids ("png"), extensions ("jpeg"), or presets
   * ("images", "documents", "media", "audio", "video", "archives", "fonts").
   * When omitted, any recognised type passes except dangerous ones.
   */
  allow?: readonly string[];
  /** Original filename sent by the client, e.g. "avatar.png". */
  filename?: string;
  /** MIME type sent by the client, e.g. "image/png". */
  declaredMime?: string;
  /** Maximum size in bytes. */
  maxSize?: number;
  /**
   * Total file size in bytes. Defaults to the length of the bytes passed in.
   * Set it when you only pass the first part of a large file.
   */
  size?: number;
  /** Accept files whose extension does not match their real type. Default false. */
  allowExtensionMismatch?: boolean;
  /** Accept files whose declared MIME type does not match their real type. Default false. */
  allowMimeMismatch?: boolean;
  /** Accept files whose type cannot be detected. Default false when `allow` is set, true otherwise. */
  allowUnknown?: boolean;
}

export interface CheckResult {
  /** True when the file passed every check. */
  ok: boolean;
  /** The real type, or undefined if it could not be detected. */
  detected: DetectedType | undefined;
  /** The first check that failed. Undefined when `ok` is true. */
  reason?: Reason;
  /** Everything suspicious found, even when `ok` is true. */
  risks: Risk[];
  /** Human-readable explanation of `reason`. */
  message?: string;
}
