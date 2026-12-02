# UploadMagic

> Know what you're really accepting.

`upload-magic` checks an uploaded file in one call: what it **really** is (from its bytes, not its name), whether that matches what the client claimed, and whether it's safe to accept.

- **Zero dependencies**, about 6 KB gzipped
- Works in **Node, browsers, Deno, Bun, Cloudflare Workers and Vercel Edge**
- **ESM and CommonJS**, with TypeScript types
- Synchronous core. No native modules, no network calls

```sh
npm install upload-magic
```

## The problem

A user uploads `avatar.png` and the browser says `image/png`. Both values come from the client, so neither can be trusted. The file could be:

- an `.exe` renamed to `.png`
- an HTML page with `<script>`, which runs if you serve it back from your domain
- an SVG with embedded JavaScript
- a real image named `shell.php`, `shell.php.jpg` or `shell.php.` that your server may execute

`upload-magic` catches all of these.

## Quick start

```ts
import { checkUpload } from "upload-magic";

const result = checkUpload(bytes, {
  allow: ["images", "pdf"],        // presets, format ids or extensions
  filename: "avatar.png",           // what the client claimed
  declaredMime: "image/png",        // what the client claimed
  maxSize: 5_000_000,
});

if (!result.ok) {
  // result.reason  → "type-not-allowed"
  // result.message → "The file is exe (application/vnd.microsoft.portable-executable), which is not an allowed type."
  // result.risks   → ["executable", "extension-mismatch", "mime-mismatch"]
  throw new Error(result.message);
}
```

`bytes` can be a `Uint8Array`, Node `Buffer`, `ArrayBuffer` or any typed array. You only need the start of the file: 4 KB is enough for most formats, and 64 KB lets Office files be told apart from plain ZIPs.

### With a `File` or `Blob` (browser, edge, Node 20+)

```ts
import { checkFile } from "upload-magic";

const result = await checkFile(input.files[0], { allow: ["images"] });
```

`checkFile` reads only the first 64 KB and picks up the file's name, type and size automatically. Run it in the browser for instant feedback, **and** on the server for security. The browser check alone can be bypassed.

### Express + multer

```ts
import multer from "multer";
import { checkUpload } from "upload-magic";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5_000_000 } });

app.post("/avatar", upload.single("avatar"), (req, res) => {
  const result = checkUpload(req.file.buffer, {
    allow: ["images"],
    filename: req.file.originalname,
    declaredMime: req.file.mimetype,
  });
  if (!result.ok) return res.status(400).json({ error: result.reason, message: result.message });
  // ...save the file
});
```

### Next.js route handler / edge

```ts
import { checkFile } from "upload-magic";

export async function POST(request: Request) {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "no-file" }, { status: 400 });

  const result = await checkFile(file, { allow: ["documents"], maxSize: 10_000_000 });
  if (!result.ok) return Response.json({ error: result.reason }, { status: 400 });
  // ...
}
```

## What it checks

| Check | Fails with | Example |
|---|---|---|
| Empty file | `empty` | 0 bytes |
| Size limit | `too-large` | over `maxSize` |
| Control characters in the filename | `invalid-filename` | `shell.php\0.jpg` |
| Dangerous extension anywhere in the name | `dangerous-extension` | `shell.php`, `shell.php.jpg`, `shell.php.`, `.htaccess` |
| Type could not be recognised | `unknown-type` | random binary, when `allow` is set |
| Real type is not in the allowlist | `type-not-allowed` | a PDF sent to an image endpoint |
| Real type can run code or render as a page | `dangerous-type` | executables, HTML, SVG, scripts, JAR/APK |
| Filename extension doesn't match the real type | `extension-mismatch` | a PNG named `photo.jpg` |
| Declared MIME type doesn't match the real type | `mime-mismatch` | HTML sent as `image/jpeg` |

`reason` is the most important failure. `risks` lists **everything** suspicious, even when `ok` is `true`. Log it.

### Options

| Option | Default | |
|---|---|---|
| `allow` | none | Formats to accept: presets, ids (`"png"`) or extensions (`"jpeg"`). Unknown entries throw, so typos can't silently allow nothing. |
| `filename` | none | Client-supplied filename. |
| `declaredMime` | none | Client-supplied MIME type. Generic types like `application/octet-stream` are ignored. |
| `maxSize` | none | Maximum size in bytes. |
| `size` | `bytes.length` | Total file size, when you pass only the start of a large file. |
| `allowExtensionMismatch` | `false` | Accept (but still report) extension mismatches. |
| `allowMimeMismatch` | `false` | Accept (but still report) MIME mismatches. |
| `allowUnknown` | `false` with `allow`, `true` without | Accept files whose type can't be recognised. |

Without `allow`, every recognised type passes **except dangerous ones**. Setting `allow` is strongly recommended.

### Presets

| Preset | Formats |
|---|---|
| `images` | png, jpg, gif, webp, avif, heic, bmp, tiff, ico, jxl |
| `documents` | pdf, docx, xlsx, pptx, odt, ods, odp, rtf, txt, epub |
| `audio` | mp3, wav, ogg, flac, m4a |
| `video` | mp4, mov, webm, mkv, avi, 3gp |
| `media` | audio + video |
| `archives` | zip, gzip, 7z, rar, tar, bz2, xz, zst |
| `fonts` | woff, woff2, ttf, otf |

Presets never include SVG or HTML. To accept SVG, allow it explicitly: `allow: ["images", "svg"]`. It will still be reported in `risks`.

## Detecting types

```ts
import { detect } from "upload-magic";

detect(bytes); // { ext: "png", mime: "image/png", category: "image" } or undefined
```

Recognised formats (about 60):

- **Images:** png, jpg, gif, webp, bmp, ico, tiff, avif, heic, jxl, psd, svg
- **Documents:** pdf, rtf, docx, xlsx, pptx, odt, ods, odp, epub, cfb (legacy Office / OLE)
- **Text:** txt, xml, html, script (`#!` files)
- **Archives:** zip, gzip, 7z, rar, tar, bz2, xz, zst
- **Audio:** mp3, wav, ogg, flac, m4a
- **Video:** mp4, mov, 3gp, webm, mkv, avi
- **Fonts:** woff, woff2, ttf, otf
- **Data:** sqlite
- **Executables:** exe/dll, elf, macho, wasm, class, jar, apk, dex, lnk

HTML detection follows the browser rules in the [WHATWG MIME Sniffing Standard](https://mimesniff.spec.whatwg.org/), so files a browser would render as a page are caught.

**Legacy Office files (`.doc`, `.xls`, `.ppt`)** share a container format with Windows installers (`.msi`), so they're detected as `cfb`. Allow `"cfb"` by id to accept them. A file named `.msi` is still blocked.

## What it doesn't do

Be clear about the limits:

- **It isn't an antivirus.** It doesn't scan for malware. Pair it with ClamAV or a cloud scanner if you need that.
- **It doesn't clean files.** It doesn't sanitise SVGs or strip metadata.
- **It doesn't make serving safe.** Still serve user uploads from a separate domain, or with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- **It doesn't yet inspect file contents in depth.** Scripts inside SVG, JavaScript in PDFs, macros in Office files and polyglot files are planned for 0.2.

## Roadmap

- **0.2:** active content in SVG / HTML / PDF, Office macros, polyglot and trailing-data detection
- **0.3:** middleware for Express, Fastify, Hono, Next.js and more; streaming input
- **0.4:** EXIF GPS detection, ZIP-bomb guard, safe filename helper, serving headers

## License

MIT
