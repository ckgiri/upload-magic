import { describe, expect, it } from "vitest";
import { detect, formats } from "../src/index.js";
import { bytes, fixtures, pad, zip } from "./fixtures.js";

const expected: Record<string, string> = {
  png: "png", jpg: "jpg", gif: "gif", webp: "webp", bmp: "bmp", ico: "ico", tiff: "tiff",
  avif: "avif", heic: "heic", jxl: "jxl", psd: "psd", svg: "svg", svgXml: "svg",
  pdf: "pdf", rtf: "rtf", docx: "docx", xlsx: "xlsx", pptx: "pptx", odt: "odt", epub: "epub", cfb: "cfb",
  zip: "zip", gzip: "gzip", "7z": "7z", rar: "rar", tar: "tar", bz2: "bz2", xz: "xz", zst: "zst",
  mp3: "mp3", mp3Frame: "mp3", wav: "wav", ogg: "ogg", flac: "flac", m4a: "m4a",
  mp4: "mp4", mov: "mov", "3gp": "3gp", webm: "webm", mkv: "mkv", avi: "avi",
  woff: "woff", woff2: "woff2", ttf: "ttf", otf: "otf", sqlite: "sqlite",
  exe: "exe", elf: "elf", macho: "macho", machoFat: "macho", class: "class", wasm: "wasm",
  dex: "dex", lnk: "lnk", jar: "jar", apk: "apk",
  html: "html", htmlScript: "html", xml: "xml", txt: "txt", script: "script",
};

describe("detect", () => {
  for (const [fixture, id] of Object.entries(expected)) {
    it(`detects ${fixture} as ${id}`, () => {
      const result = detect(fixtures[fixture as keyof typeof fixtures]);
      expect(result?.ext).toBe(id);
      expect(result?.mime).toBe(formats[id]!.mime);
    });
  }

  it("has a test for every format", () => {
    const tested = new Set(Object.values(expected));
    const untested = Object.keys(formats).filter((id) => !tested.has(id) && !["ods", "odp"].includes(id));
    expect(untested).toEqual([]);
  });

  it("detects ODF spreadsheets and presentations", () => {
    expect(detect(zip([{ name: "mimetype", data: "application/vnd.oasis.opendocument.spreadsheet" }]))?.ext).toBe("ods");
    expect(detect(zip([{ name: "mimetype", data: "application/vnd.oasis.opendocument.presentation" }]))?.ext).toBe("odp");
  });

  it("returns undefined for empty input", () => {
    expect(detect(new Uint8Array())).toBeUndefined();
  });

  it("returns undefined for unrecognised binary data", () => {
    expect(detect(bytes([0x00, 0x13, 0x37, 0x00, 0xde, 0xad, 0xbe, 0xef]))).toBeUndefined();
  });

  it("accepts ArrayBuffer, typed arrays and DataView", () => {
    const png = fixtures.png;
    expect(detect(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength))?.ext).toBe("png");
    expect(detect(new DataView(png.buffer, png.byteOffset, png.byteLength))?.ext).toBe("png");
    const offset = bytes(pad(4), png).subarray(4);
    expect(detect(offset)?.ext).toBe("png");
  });

  it("rejects unsupported input types", () => {
    expect(() => detect("hello" as never)).toThrow(TypeError);
  });

  it("detects HTML after leading whitespace and a UTF-8 BOM", () => {
    expect(detect(bytes([0xef, 0xbb, 0xbf], "\r\n <html>"))?.ext).toBe("html");
  });

  it("detects lowercase and mixed-case HTML tags", () => {
    expect(detect(bytes("<HtMl><body>"))?.ext).toBe("html");
    expect(detect(bytes("<iframe src=x>"))?.ext).toBe("html");
    expect(detect(bytes("<!-- x --><p>hi"))?.ext).toBe("html");
  });

  it("detects XHTML inside an XML prolog as HTML", () => {
    expect(detect(bytes('<?xml version="1.0"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml">'))?.ext).toBe("html");
  });

  it("does not treat words that start with a tag-like prefix as HTML", () => {
    expect(detect(bytes("<abc> not html"))?.ext).toBe("txt");
    expect(detect(bytes("<boring list>"))?.ext).toBe("txt");
  });

  it("does not mistake text that starts like a magic number for a binary format", () => {
    expect(detect(bytes("MZ is a postcode prefix\n"))?.ext).toBe("txt");
    expect(detect(bytes("ID3,track,artist\n1,2,3\n"))?.ext).toBe("txt");
    expect(detect(bytes("BMW,Audi,VW\nred,blue,green\n"))?.ext).toBe("txt");
    expect(detect(bytes("OggSomething else\n"))?.ext).toBe("txt");
  });

  it("detects a ZIP with data descriptors (unknown sizes) by scanning for headers", () => {
    const docx = zip([{ name: "[Content_Types].xml", data: "<Types/>" }, { name: "word/document.xml" }]);
    // Set the "sizes in data descriptor" flag and zero the sizes on the first entry.
    docx[6] = 0x08;
    docx.fill(0, 18, 26);
    expect(detect(docx)?.ext).toBe("docx");
  });

  it("detects a Java class versus a universal Mach-O binary", () => {
    expect(detect(fixtures.class)?.ext).toBe("class");
    expect(detect(fixtures.machoFat)?.ext).toBe("macho");
  });

  it("does not detect AAC ADTS frames as MP3", () => {
    expect(detect(bytes([0xff, 0xf1, 0x50, 0x80], pad(24)))?.ext).not.toBe("mp3");
  });
});
