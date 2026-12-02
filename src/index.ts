export { detect, HEAD_SIZE } from "./detect.js";
export { checkUpload, checkFile, detectFile, resolveAllowList } from "./check.js";
export { formats, getFormat, presets, DANGEROUS_EXTENSIONS } from "./formats.js";
export type {
  BytesInput,
  Category,
  CheckOptions,
  CheckResult,
  DangerTag,
  DetectedType,
  FormatInfo,
  Reason,
  Risk,
} from "./types.js";
