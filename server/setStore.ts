// Saves custom question sets and their pictures as files, so they survive restarts.
// Point DATA_DIR at a persistent volume in production (the Dockerfile uses /app/data).

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
import { SET_CODE_CHARS, checkSet, isSetCode, type CustomSet } from "../shared/custom";

export const MAX_SET_BYTES = 300 * 1024;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface Stored { code: string; set: CustomSet; editHash: string; created: number; updated: number }

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

/** Recognise an image by its first bytes, not by what the upload claims to be. */
export function imageKind(b: Uint8Array): "png" | "jpg" | "webp" | "gif" | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  if (b.length > 6 && String.fromCharCode(...b.slice(0, 6)).startsWith("GIF8")) return "gif";
  return null;
}

export const IMAGE_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

export class SetStore {
  private setsDir: string;
  readonly imgDir: string;
  private ready: Promise<void>;
  private cache = new Map<string, CustomSet>();

  constructor(dir: string) {
    this.setsDir = join(dir, "sets");
    this.imgDir = join(dir, "img");
    this.ready = Promise.all([mkdir(this.setsDir, { recursive: true }), mkdir(this.imgDir, { recursive: true })]).then(() => {});
    // If the folder can't be made, saving reports an error; the rest of the game still runs.
    this.ready.catch((e) => console.error(`Can't use ${dir} for question sets:`, e?.message ?? e));
  }

  private path(code: string) { return join(this.setsDir, `${code}.json`); }

  private async read(code: string): Promise<Stored | null> {
    if (!isSetCode(code)) return null;
    await this.ready;
    try { return JSON.parse(await readFile(this.path(code), "utf8")) as Stored; } catch { return null; }
  }

  private async write(s: Stored) {
    const tmp = `${this.path(s.code)}.${randomBytes(4).toString("hex")}.tmp`;
    await writeFile(tmp, JSON.stringify(s));
    await rename(tmp, this.path(s.code));
    this.cache.set(s.code, s.set);
  }

  async get(code: string): Promise<CustomSet | null> {
    if (!isSetCode(code)) return null;
    const hit = this.cache.get(code);
    if (hit) return hit;
    const s = await this.read(code);
    // A save may have landed while the file was being read; keep the newer set it cached.
    if (s && !this.cache.has(code)) this.cache.set(code, s.set);
    return this.cache.get(code) ?? s?.set ?? null;
  }

  /**
   * Save a set. With the code and edit key it was first saved with, it updates
   * that set; otherwise it saves a new one. The edit key is only returned once,
   * to whoever made the set, and only its hash is kept.
   */
  async save(raw: unknown, code?: unknown, editKey?: unknown):
    Promise<{ ok: true; code: string; editKey?: string } | { ok: false; problems: string[] }> {
    const checked = checkSet(raw);
    if (!checked.ok) return checked;
    await this.ready;
    const now = Date.now();
    if (isSetCode(code) && typeof editKey === "string" && editKey) {
      const old = await this.read(code);
      if (old && old.editHash === hash(editKey)) {
        await this.write({ ...old, set: checked.set, updated: now });
        return { ok: true, code };
      }
    }
    let c = "";
    for (let tries = 0; tries < 20; tries++) {
      c = Array.from(randomBytes(6), (b) => SET_CODE_CHARS[b % SET_CODE_CHARS.length]).join("");
      if (!(await this.read(c))) break;
    }
    const key = randomBytes(18).toString("base64url");
    await this.write({ code: c, set: checked.set, editHash: hash(key), created: now, updated: now });
    return { ok: true, code: c, editKey: key };
  }

  /** Keep an uploaded picture and return the address it's served at. */
  async saveImage(bytes: Uint8Array): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
    if (bytes.length === 0) return { ok: false, message: "The picture is empty." };
    if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, message: "Pictures can be up to 2 MB." };
    const kind = imageKind(bytes);
    if (!kind) return { ok: false, message: "Use a PNG, JPEG, WebP or GIF picture." };
    await this.ready;
    const id = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
    await writeFile(join(this.imgDir, `${id}.${kind}`), bytes);
    return { ok: true, url: `/custom-img/${id}.${kind}` };
  }
}
