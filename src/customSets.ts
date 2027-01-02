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

/** The board the room is playing: a custom set once it has loaded, or the built-in level and set. */
export function useBoard(state: RoomState | null): Category[] | null {
  const code = state?.custom?.code ?? null;
  const [custom, setCustom] = useState<{ code: string; board: Category[] } | null>(null);
  useEffect(() => {
    if (!code) return;
    let live = true;
    fetchSet(code).then((s) => { if (live && s) setCustom({ code, board: s.categories }); });
    return () => { live = false; };
  }, [code]);
  if (!state) return null;
  if (!code) return boardOf(state.level, state.set);
  return custom?.code === code ? custom.board : null;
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

/** Shrink a big photo so it fits the 2 MB limit, keeping it sharp enough for a TV. */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= 1.8 * 1024 * 1024 || file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("shrink"))), "image/jpeg", 0.85));
}

export async function uploadImage(file: File): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  try {
    const body = await shrink(file);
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

export function mySets(): MySet[] {
  try {
    const x = JSON.parse(store.get(MINE) ?? "[]");
    return Array.isArray(x) ? x.filter((s) => s && typeof s.code === "string" && typeof s.name === "string") : [];
  } catch {
    return [];
  }
}

export function rememberSet(s: MySet) {
  const rest = mySets().filter((x) => x.code !== s.code);
  const old = mySets().find((x) => x.code === s.code);
  store.set(MINE, JSON.stringify([{ ...old, ...s }, ...rest].slice(0, 50)));
}

export function forgetMySet(code: string) {
  store.set(MINE, JSON.stringify(mySets().filter((x) => x.code !== code)));
}
