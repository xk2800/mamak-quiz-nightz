import { useEffect, useState } from "react";
import type { RoomState } from "../shared/protocol";
import { LEVEL_NAMES, boardOf, type Category } from "../shared/questions";
import type { CustomSet } from "../shared/custom";
import { store } from "./storage";

// ---------- Loading sets from the server ----------

const loaded = new Map<string, Promise<CustomSet | null>>();

/** A saved set by its share code, or null if there isn't one. Cached per page. */
export function fetchSet(code: string): Promise<CustomSet | null> {
  let p = loaded.get(code);
  if (!p) {
    p = fetch(`/api/sets/${code}`).then((r) => (r.ok ? r.json() : null)).then((b) => (b?.set as CustomSet) ?? null).catch(() => null);
    p.then((s) => { if (!s) loaded.delete(code); });
    loaded.set(code, p);
  }
  return p;
}

/** Forget a cached set, after it was saved again. */
export function forgetSet(code: string) { loaded.delete(code); }

export type BoardLoad = { board: Category[] | null; failed: boolean };

/**
 * The board the room is playing. A custom set comes from the room itself, as the
 * host picked it, so every screen shows the same questions even if the set is
 * edited later. A failed load tries again by itself, a little slower each time.
 */
export function useBoard(state: RoomState | null): BoardLoad {
  const room = state?.code ?? null;
  const rev = state?.custom?.rev ?? null;
  const want = room && rev ? `${room}/${rev}` : null;
  const [got, setGot] = useState<{ key: string; board: Category[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!want || !room) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setFailed(false);
    const load = (tries: number) => {
      fetch(`/api/rooms/${room}/board`)
        .then((r) => (r.ok ? r.json() : null))
        .then((b: { rev?: string; categories?: Category[] } | null) => {
          if (!live) return;
          if (b?.rev === rev && Array.isArray(b.categories)) { setGot({ key: want, board: b.categories }); setFailed(false); return; }
          // A newer pick arrives as a new room state, which starts a new load.
          if (b?.rev && b.rev !== rev) return;
          throw new Error("load");
        })
        .catch(() => {
          if (!live) return;
          setFailed(true);
          timer = setTimeout(() => load(tries + 1), Math.min(15_000, 2_000 * 2 ** tries));
        });
    };
    load(0);
    return () => { live = false; clearTimeout(timer); };
  }, [want, room, rev]);
  if (!state) return { board: null, failed: false };
  if (!want) return { board: boardOf(state.level, state.set), failed: false };
  return got?.key === want ? { board: got.board, failed: false } : { board: null, failed };
}

/** What to call the board being played, like "Medium · Set 3" or a custom set's name. */
export function boardLabel(state: RoomState): string {
  return state.custom ? state.custom.name : `${LEVEL_NAMES[state.level]} · Set ${state.set}`;
}

// ---------- Saving ----------

export type SaveResult = { ok: true; code: string; editKey?: string } | { ok: false; problems: string[] };

export async function saveSet(set: CustomSet, code?: string, editKey?: string): Promise<SaveResult> {
  try {
    const r = await fetch("/api/sets", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ set, code, editKey }),
    });
    const body = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, code: body.code, editKey: body.editKey };
    return { ok: false, problems: body.problems ?? [body.message ?? "The set couldn't be saved."] };
  } catch {
    return { ok: false, problems: ["Couldn't reach the game server. Check your connection and try again."] };
  }
}

const IMAGE_LIMIT = 2 * 1024 * 1024; // the server's limit
const TOO_BIG = "Pictures can be up to 2 MB. Try a smaller one.";

/** Delete a set made on this browser, and forget it here too. */
export async function deleteSet(code: string, editKey: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const r = await fetch(`/api/sets/${code}`, {
      method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ editKey }),
    });
    const b = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 404) return { ok: false, message: b.message ?? "The set couldn't be deleted." };
  } catch {
    return { ok: false, message: "Couldn't reach the game server. Check your connection and try again." };
  }
  forgetSet(code);
  forgetMySet(code);
  const keys = editKeys();
  delete keys[code];
  store.set(KEYS, JSON.stringify(keys));
  return { ok: true };
}

/** Shrink a big photo so it fits the 2 MB limit, keeping it sharp enough for a TV. Null if it still won't fit. */
async function shrink(file: File): Promise<Blob | null> {
  if (file.size <= 1.8 * 1024 * 1024) return file;
  if (file.type === "image/gif") return null; // shrinking would lose the animation
  const bmp = await createImageBitmap(file);
  // Try smaller sizes and lower quality until it fits.
  for (const [side, quality] of [[1920, 0.85], [1920, 0.7], [1600, 0.7], [1280, 0.65], [1024, 0.6]] as const) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob && blob.size <= IMAGE_LIMIT) return blob;
  }
  return null;
}

export async function uploadImage(file: File): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  try {
    const body = await shrink(file);
    if (!body || body.size > IMAGE_LIMIT) return { ok: false, message: TOO_BIG };
    const r = await fetch("/api/images", { method: "POST", body });
    const b = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, url: b.url } : { ok: false, message: b.message ?? "The picture couldn't be uploaded." };
  } catch {
    return { ok: false, message: "The picture couldn't be uploaded. Try a smaller PNG or JPEG." };
  }
}

// ---------- Sets made on this browser ----------

export interface MySet { code: string; name: string; editKey?: string }
const MINE = "mq-my-sets";
// Edit keys live apart from the list, which only keeps the 50 newest, so an older set stays editable.
const KEYS = "mq-edit-keys";

function editKeys(): Record<string, string> {
  try {
    const x = JSON.parse(store.get(KEYS) ?? "{}");
    return x && typeof x === "object" && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
}

/** Move any edit keys still kept in the list (the older format) into the key map, before the list is rewritten. */
function migrateKeys(list: MySet[]) {
  const keys = editKeys();
  let moved = false;
  for (const s of list) if (s.editKey && !keys[s.code]) { keys[s.code] = s.editKey; moved = true; }
  if (moved) store.set(KEYS, JSON.stringify(keys));
}

export function mySets(): MySet[] {
  let list: MySet[] = [];
  try {
    const x = JSON.parse(store.get(MINE) ?? "[]");
    list = Array.isArray(x) ? x.filter((s) => s && typeof s.code === "string" && typeof s.name === "string") : [];
  } catch { /* start fresh */ }
  const keys = editKeys();
  return list.map((s) => (keys[s.code] ? { ...s, editKey: keys[s.code] } : s));
}

/** The edit key for a set made on this browser, even one that has dropped off the list. */
export function editKeyFor(code: string): string | undefined {
  return editKeys()[code] ?? mySets().find((s) => s.code === code)?.editKey;
}

export function rememberSet(s: MySet) {
  const list = mySets();
  migrateKeys(list);
  const old = list.find((x) => x.code === s.code);
  const editKey = s.editKey ?? old?.editKey;
  if (editKey) store.set(KEYS, JSON.stringify({ ...editKeys(), [s.code]: editKey }));
  const rest = list.filter((x) => x.code !== s.code).map(({ editKey: _k, ...x }) => x);
  store.set(MINE, JSON.stringify([{ code: s.code, name: s.name }, ...rest].slice(0, 50)));
}

export function forgetMySet(code: string) {
  migrateKeys(mySets());
  store.set(MINE, JSON.stringify(mySets().filter((x) => x.code !== code).map(({ editKey: _k, ...x }) => x)));
}
