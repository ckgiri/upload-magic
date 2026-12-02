import { describe, expect, it } from "vitest";
import { checkFile, checkUpload, presets, resolveAllowList } from "../src/index.js";
import { bytes, fixtures } from "./fixtures.js";

describe("checkUpload: happy paths", () => {
  it("accepts a real PNG with matching name and MIME type", () => {
    const r = checkUpload(fixtures.png, { allow: ["images"], filename: "avatar.png", declaredMime: "image/png" });
    expect(r).toEqual({ ok: true, detected: { ext: "png", mime: "image/png", category: "image" }, risks: [] });
  });

  it("accepts common alternative names and MIME types", () => {
    expect(checkUpload(fixtures.jpg, { allow: ["jpeg"], filename: "IMG_0001.JPEG", declaredMime: "image/jpg" }).ok).toBe(true);
    expect(checkUpload(fixtures.zip, { allow: ["zip"], filename: "a.zip", declaredMime: "application/x-zip-compressed" }).ok).toBe(true);
    expect(checkUpload(fixtures.txt, { allow: ["csv"], filename: "people.csv", declaredMime: "text/csv" }).ok).toBe(true);
  });

  it("ignores generic declared MIME types", () => {
    expect(checkUpload(fixtures.pdf, { allow: ["pdf"], declaredMime: "application/octet-stream" }).ok).toBe(true);
    expect(checkUpload(fixtures.pdf, { allow: ["pdf"], declaredMime: "" }).ok).toBe(true);
  });

  it("ignores MIME parameters and case", () => {
    expect(checkUpload(fixtures.txt, { allow: ["txt"], declaredMime: "Text/Plain; charset=UTF-8" }).ok).toBe(true);
  });

  it("accepts plain text with extensions it does not know", () => {
    expect(checkUpload(fixtures.txt, { allow: ["txt"], filename: "main.c" }).ok).toBe(true);
    expect(checkUpload(fixtures.txt, { allow: ["txt"], filename: "Dockerfile" }).ok).toBe(true);
  });

  it("accepts any recognised, harmless type when no allowlist is given", () => {
    expect(checkUpload(fixtures.mp4).ok).toBe(true);
    expect(checkUpload(fixtures.zip).ok).toBe(true);
  });
});

describe("checkUpload: attacks", () => {
  it("rejects an executable renamed to .png", () => {
    const r = checkUpload(fixtures.exe, { allow: ["images"], filename: "avatar.png", declaredMime: "image/png" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("type-not-allowed");
    expect(r.detected?.ext).toBe("exe");
    expect(r.risks).toEqual(expect.arrayContaining(["executable", "extension-mismatch", "mime-mismatch"]));
  });

  it("rejects HTML uploaded as an image", () => {
    const r = checkUpload(fixtures.htmlScript, { allow: ["images"], filename: "cat.jpg", declaredMime: "image/jpeg" });
    expect(r.ok).toBe(false);
    expect(r.detected?.ext).toBe("html");
    expect(r.risks).toContain("html");
  });

  it("rejects SVG unless explicitly allowed", () => {
    const blocked = checkUpload(fixtures.svg, { allow: ["images"], filename: "logo.svg" });
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe("dangerous-extension");

    const allowed = checkUpload(fixtures.svg, { allow: ["images", "svg"], filename: "logo.svg", declaredMime: "image/svg+xml" });
    expect(allowed.ok).toBe(true);
    expect(allowed.risks).toEqual(["svg"]);
  });

  it("rejects dangerous types by default when there is no allowlist", () => {
    for (const f of [fixtures.exe, fixtures.elf, fixtures.html, fixtures.svg, fixtures.script, fixtures.jar]) {
      const r = checkUpload(f);
      expect(r.ok).toBe(false);
      expect(r.reason).toBe("dangerous-type");
    }
  });

  it("rejects a real image with a server-side script extension", () => {
    const r = checkUpload(fixtures.jpg, { allow: ["images"], filename: "shell.php" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("dangerous-extension");
  });

  it("rejects double extensions hiding a script", () => {
    const r = checkUpload(fixtures.jpg, { allow: ["images"], filename: "shell.php.jpg" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("dangerous-extension");
  });

  it("rejects trailing dots and spaces that Windows strips", () => {
    expect(checkUpload(fixtures.jpg, { allow: ["images"], filename: "shell.php." }).reason).toBe("dangerous-extension");
    expect(checkUpload(fixtures.jpg, { allow: ["images"], filename: "shell.php. . " }).reason).toBe("dangerous-extension");
  });

  it("rejects NUL bytes and control characters in filenames", () => {
    const r = checkUpload(fixtures.jpg, { allow: ["images"], filename: "shell.php\u0000.jpg" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("invalid-filename");
  });

  it("rejects .htaccess uploads", () => {
    expect(checkUpload(fixtures.txt, { allow: ["txt"], filename: ".htaccess" }).reason).toBe("dangerous-extension");
  });

  it("only looks at the base name of paths", () => {
    expect(checkUpload(fixtures.png, { allow: ["png"], filename: "C:\\Users\\me.php\\photo.png" }).ok).toBe(true);
  });

  it("requires legacy Office (OLE) files to be allowed by id, since .doc and .msi share a format", () => {
    expect(() => checkUpload(fixtures.cfb, { allow: ["doc"] })).toThrow(/unknown format or preset "doc"/);
    expect(checkUpload(fixtures.cfb, { allow: ["documents"] }).reason).toBe("type-not-allowed");
    expect(checkUpload(fixtures.cfb, { allow: ["cfb"], filename: "report.doc", declaredMime: "application/msword" }).ok).toBe(true);
  });

  it("still blocks an installer named .msi even when cfb is allowed", () => {
    expect(checkUpload(fixtures.cfb, { allow: ["cfb"], filename: "setup.msi" }).reason).toBe("dangerous-extension");
  });

  it("rejects Java and Android packages disguised as ZIP files", () => {
    const r = checkUpload(fixtures.jar, { allow: ["zip"], filename: "photos.zip" });
    expect(r.ok).toBe(false);
    expect(r.detected?.ext).toBe("jar");
  });

  it("rejects text pretending to be an image", () => {
    const r = checkUpload(fixtures.txt, { allow: ["images", "txt"], filename: "photo.png", declaredMime: "image/png" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("extension-mismatch");
  });

  it("does not let text/html through as plain text", () => {
    const r = checkUpload(fixtures.txt, { allow: ["txt"], declaredMime: "text/html" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("mime-mismatch");
  });
});

describe("checkUpload: mismatches", () => {
  it("flags an extension mismatch between two allowed types", () => {
    const r = checkUpload(fixtures.png, { allow: ["images"], filename: "photo.jpg" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("extension-mismatch");
  });

  it("flags a MIME mismatch between two allowed types", () => {
    const r = checkUpload(fixtures.png, { allow: ["images"], declaredMime: "image/jpeg" });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("mime-mismatch");
  });

  it("can tolerate mismatches while still reporting them", () => {
    const r = checkUpload(fixtures.png, {
      allow: ["images"],
      filename: "photo.jpg",
      declaredMime: "image/jpeg",
      allowExtensionMismatch: true,
      allowMimeMismatch: true,
    });
    expect(r.ok).toBe(true);
    expect(r.risks).toEqual(["extension-mismatch", "mime-mismatch"]);
  });
});

describe("checkUpload: size and unknown types", () => {
  it("rejects empty files", () => {
    expect(checkUpload(new Uint8Array()).reason).toBe("empty");
  });

  it("enforces maxSize using the bytes or the size option", () => {
    expect(checkUpload(fixtures.png, { maxSize: 10 }).reason).toBe("too-large");
    expect(checkUpload(fixtures.png, { maxSize: 1000, size: 5000 }).reason).toBe("too-large");
    expect(checkUpload(fixtures.png, { maxSize: 1000 }).ok).toBe(true);
  });

  it("rejects unknown types when an allowlist is set", () => {
    const unknown = bytes([0x00, 0x13, 0x37, 0x00, 0xde, 0xad]);
    expect(checkUpload(unknown, { allow: ["images"] }).reason).toBe("unknown-type");
    expect(checkUpload(unknown, { allow: ["images"], allowUnknown: true }).ok).toBe(true);
  });

  it("allows unknown types without an allowlist but reports them", () => {
    const r = checkUpload(bytes([0x00, 0x13, 0x37, 0x00]));
    expect(r.ok).toBe(true);
    expect(r.risks).toEqual(["unknown-type"]);
  });

  it("can reject unknown types without an allowlist", () => {
    expect(checkUpload(bytes([0x00, 0x13, 0x37, 0x00]), { allowUnknown: false }).reason).toBe("unknown-type");
  });
});

describe("allowlists", () => {
  it("expands presets, ids and extensions", () => {
    const ids = resolveAllowList(["images", "pdf", "JPEG", ".docx"]);
    for (const id of presets.images!) expect(ids.has(id)).toBe(true);
    expect(ids.has("pdf")).toBe(true);
    expect(ids.has("jpg")).toBe(true);
    expect(ids.has("docx")).toBe(true);
  });

  it("throws on typos instead of silently allowing nothing", () => {
    expect(() => checkUpload(fixtures.png, { allow: ["imgs"] })).toThrow(/unknown format or preset "imgs"/);
  });

  it("never includes dangerous formats in presets", () => {
    for (const ids of Object.values(presets)) {
      for (const id of ids) expect(["svg", "html", "exe", "script"]).not.toContain(id);
    }
  });

  it("explains failures in a message", () => {
    const r = checkUpload(fixtures.exe, { allow: ["images"] });
    expect(r.message).toMatch(/exe/);
  });
});

describe("checkFile", () => {
  it("reads name, type and size from a File", async () => {
    const file = new File([fixtures.exe], "avatar.png", { type: "image/png" });
    const r = await checkFile(file, { allow: ["images"] });
    expect(r.ok).toBe(false);
    expect(r.detected?.ext).toBe("exe");
    expect(r.risks).toEqual(expect.arrayContaining(["extension-mismatch", "mime-mismatch"]));
  });

  it("uses the full file size for maxSize, not just the bytes read", async () => {
    const big = new Uint8Array(200_000);
    big.set(fixtures.png);
    const r = await checkFile(new Blob([big]), { allow: ["png"], maxSize: 100_000 });
    expect(r.reason).toBe("too-large");
  });

  it("lets options override what the File reports", async () => {
    const file = new File([fixtures.png], "photo.jpg", { type: "image/jpeg" });
    const r = await checkFile(file, { allow: ["png"], filename: "photo.png", declaredMime: "image/png" });
    expect(r.ok).toBe(true);
  });
});
