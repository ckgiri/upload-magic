import type { BytesInput } from "./types.js";

/** Normalise any supported input to a Uint8Array view (no copy). */
export function toBytes(input: BytesInput): Uint8Array {
  if (input instanceof Uint8Array) return input;
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  const tag = Object.prototype.toString.call(input);
  if (tag === "[object ArrayBuffer]" || tag === "[object SharedArrayBuffer]") {
    return new Uint8Array(input as ArrayBufferLike);
  }
  throw new TypeError(
    "upload-magic: expected a Uint8Array, Buffer, ArrayBuffer, SharedArrayBuffer or typed array"
  );
}

/** True when `b` holds exactly the bytes `sig` starting at `offset`. */
export function hasBytes(b: Uint8Array, sig: readonly number[], offset = 0): boolean {
  if (b.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (b[offset + i] !== sig[i]) return false;
  }
  return true;
}

/** True when `b` holds the ASCII string `s` starting at `offset`. */
export function hasAscii(b: Uint8Array, s: string, offset = 0): boolean {
  if (b.length < offset + s.length) return false;
  for (let i = 0; i < s.length; i++) {
    if (b[offset + i] !== s.charCodeAt(i)) return false;
  }
  return true;
}

/** Read `length` bytes at `offset` as a Latin-1 string (safe for any bytes). */
export function readAscii(b: Uint8Array, offset: number, length: number): string {
  const end = Math.min(b.length, offset + length);
  let out = "";
  for (let i = offset; i < end; i++) out += String.fromCharCode(b[i]!);
  return out;
}

export function u16le(b: Uint8Array, o: number): number {
  return (b[o] ?? 0) | ((b[o + 1] ?? 0) << 8);
}

export function u32le(b: Uint8Array, o: number): number {
  return ((b[o] ?? 0) | ((b[o + 1] ?? 0) << 8) | ((b[o + 2] ?? 0) << 16) | ((b[o + 3] ?? 0) << 24)) >>> 0;
}

export function u32be(b: Uint8Array, o: number): number {
  return (((b[o] ?? 0) << 24) | ((b[o + 1] ?? 0) << 16) | ((b[o + 2] ?? 0) << 8) | (b[o + 3] ?? 0)) >>> 0;
}

/** Find `sig` in `b` at or after `from`. Returns -1 when absent. */
export function indexOfBytes(b: Uint8Array, sig: readonly number[], from = 0): number {
  const first = sig[0];
  const last = b.length - sig.length;
  outer: for (let i = Math.max(0, from); i <= last; i++) {
    if (b[i] !== first) continue;
    for (let j = 1; j < sig.length; j++) {
      if (b[i + j] !== sig[j]) continue outer;
    }
    return i;
  }
  return -1;
}
