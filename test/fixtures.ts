/** Small byte builders for tests. Each returns the minimal header of a format. */

export function bytes(...parts: (number[] | string | Uint8Array)[]): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  for (const p of parts) {
    if (typeof p === "string") for (const c of p) out.push(c.charCodeAt(0) & 0xff);
    else out.push(...p);
  }
  return new Uint8Array(out);
}

export const pad = (n: number, value = 0): number[] => new Array(n).fill(value);

const u16le = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const u32le = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
const u32be = (n: number) => [(n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];

/** An ISO base media "ftyp" box with the given brands. */
export function ftyp(major: string, ...compatible: string[]): Uint8Array<ArrayBuffer> {
  const size = 16 + compatible.length * 4;
  return bytes(u32be(size), "ftyp", major, [0, 0, 0, 0], ...compatible, pad(16));
}

/** A ZIP file made of stored (uncompressed) entries. */
export function zip(entries: { name: string; data?: string }[]): Uint8Array<ArrayBuffer> {
  const parts: (number[] | string)[] = [];
  for (const { name, data = "" } of entries) {
    parts.push(
      [0x50, 0x4b, 0x03, 0x04],
      u16le(20), // version
      u16le(0), // flags
      u16le(0), // method: stored
      u16le(0), u16le(0), // time, date
      u32le(0), // crc (not checked)
      u32le(data.length),
      u32le(data.length),
      u16le(name.length),
      u16le(0), // extra length
      name,
      data
    );
  }
  parts.push([0x50, 0x4b, 0x05, 0x06], pad(18));
  return bytes(...parts);
}

export const fixtures = {
  png: bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pad(24)),
  jpg: bytes([0xff, 0xd8, 0xff, 0xe0], pad(24)),
  gif: bytes("GIF89a", pad(24)),
  webp: bytes("RIFF", u32le(100), "WEBPVP8 ", pad(16)),
  bmp: bytes("BM", u32le(1000), u32le(0), u32le(54), u32le(40), pad(24)),
  ico: bytes([0, 0, 1, 0], u16le(1), [16, 16, 0, 0], pad(16)),
  tiff: bytes([0x49, 0x49, 0x2a, 0x00], pad(24)),
  avif: ftyp("avif", "mif1", "miaf"),
  heic: ftyp("heic", "mif1", "heic"),
  jxl: bytes([0xff, 0x0a], pad(24)),
  psd: bytes("8BPS", [0, 1], pad(24)),
  svg: bytes('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>'),
  svgXml: bytes('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'),

  pdf: bytes("%PDF-1.7\n", pad(24, 0x20)),
  rtf: bytes("{\\rtf1\\ansi hello}"),
  docx: zip([{ name: "[Content_Types].xml", data: "<Types/>" }, { name: "_rels/.rels" }, { name: "word/document.xml" }]),
  xlsx: zip([{ name: "[Content_Types].xml" }, { name: "xl/workbook.xml" }]),
  pptx: zip([{ name: "[Content_Types].xml" }, { name: "ppt/presentation.xml" }]),
  odt: zip([{ name: "mimetype", data: "application/vnd.oasis.opendocument.text" }, { name: "content.xml" }]),
  epub: zip([{ name: "mimetype", data: "application/epub+zip" }, { name: "META-INF/container.xml" }]),
  cfb: bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], pad(24)),

  zip: zip([{ name: "hello.txt", data: "hi" }]),
  gzip: bytes([0x1f, 0x8b, 0x08, 0x00], pad(24)),
  "7z": bytes([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], pad(24)),
  rar: bytes("Rar!\x1a\x07\x01\x00", pad(24)),
  tar: bytes("hello.txt", pad(248), "ustar\x0000", pad(256)),
  bz2: bytes("BZh91AY&SY", pad(16)),
  xz: bytes([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00], pad(24)),
  zst: bytes([0x28, 0xb5, 0x2f, 0xfd], pad(24)),

  mp3: bytes("ID3", [4, 0, 0], pad(24)),
  mp3Frame: bytes([0xff, 0xfb, 0x90, 0x64], pad(24)),
  wav: bytes("RIFF", u32le(100), "WAVEfmt ", pad(16)),
  ogg: bytes("OggS", [0], pad(24)),
  flac: bytes("fLaC", pad(24)),
  m4a: ftyp("M4A ", "M4A ", "mp42", "isom"),
  mp4: ftyp("isom", "isom", "iso2", "mp41"),
  mov: ftyp("qt  ", "qt  "),
  "3gp": ftyp("3gp5", "3gp5", "isom"),
  webm: bytes([0x1a, 0x45, 0xdf, 0xa3], [0x9f, 0x42, 0x86, 0x81, 0x01], [0x42, 0x82, 0x84], "webm", pad(24)),
  mkv: bytes([0x1a, 0x45, 0xdf, 0xa3], [0x9f, 0x42, 0x86, 0x81, 0x01], [0x42, 0x82, 0x88], "matroska", pad(24)),
  avi: bytes("RIFF", u32le(100), "AVI LIST", pad(16)),

  woff: bytes("wOFF", pad(24)),
  woff2: bytes("wOF2", pad(24)),
  ttf: bytes([0x00, 0x01, 0x00, 0x00, 0x00, 0x10], pad(24)),
  otf: bytes("OTTO", [0x00, 0x0a], pad(24)),
  sqlite: bytes("SQLite format 3\x00", pad(24)),

  exe: bytes("MZ", [0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00], pad(52), "PE\x00\x00", pad(24)),
  elf: bytes([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01], pad(24)),
  macho: bytes([0xcf, 0xfa, 0xed, 0xfe], pad(24)),
  machoFat: bytes([0xca, 0xfe, 0xba, 0xbe], [0, 0, 0, 2], pad(24)),
  class: bytes([0xca, 0xfe, 0xba, 0xbe], [0, 0, 0, 61], pad(24)),
  wasm: bytes([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]),
  dex: bytes("dex\n035\x00", pad(24)),
  lnk: bytes([0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00], pad(24)),
  jar: zip([{ name: "META-INF/MANIFEST.MF", data: "Manifest-Version: 1.0" }, { name: "com/example/Main.class" }]),
  apk: zip([{ name: "AndroidManifest.xml" }, { name: "classes.dex" }]),

  html: bytes("<!DOCTYPE html><html><body>hi</body></html>"),
  htmlScript: bytes("  \n<script>alert(1)</script>"),
  xml: bytes('<?xml version="1.0"?><root/>'),
  txt: bytes("name,age\nada,36\n"),
  script: bytes("#!/bin/sh\nrm -rf /\n"),
};
