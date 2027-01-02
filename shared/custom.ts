// Question sets that people make themselves, in the editor or from a spreadsheet.
// A custom set has 1 to 8 categories, each with one question for every tier
// (200 to 1000 points), so points and sips work the same as the built-in sets.

import { POINTS, type Category, type Question } from "./questions";

export interface CustomSet { name: string; categories: Category[] }

export const CUSTOM_LIMITS = {
  name: 60, categories: 8, title: 40, subtitle: 90, question: 400, answer: 200, note: 400, picture: 500,
} as const;

/** Share codes: 6 letters, with no I or O so they're easy to read out. */
export const SET_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const isSetCode = (x: unknown): x is string => typeof x === "string" && /^[A-HJ-NP-Z]{6}$/.test(x);

/** An uploaded picture lives on this server; a spreadsheet can also link to one with https. */
export function isPicture(x: unknown): x is string {
  if (typeof x !== "string" || x.length > CUSTOM_LIMITS.picture) return false;
  if (/^\/custom-img\/[a-z0-9]{16,40}\.(png|jpg|webp|gif)$/.test(x)) return true;
  try {
    const u = new URL(x);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

const clean = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");

export const tierName = (r: number) => `${POINTS[r]} points`;

/** An empty set for the editor to start from. */
export function blankSet(categories = 6): CustomSet {
  return {
    name: "",
    categories: Array.from({ length: categories }, () => blankCategory()),
  };
}

export function blankCategory(): Category {
  return { t: "", s: "", q: POINTS.map(() => ["", "", ""] as Question) };
}

/**
 * Check a set and tidy it up. Returns the cleaned set, or a list of plain
 * problems like "Category 2, 600 points: the answer is empty".
 */
export function checkSet(raw: unknown): { ok: true; set: CustomSet } | { ok: false; problems: string[] } {
  const problems: string[] = [];
  const x = (raw && typeof raw === "object" ? raw : {}) as Partial<CustomSet>;
  const name = clean(x.name, CUSTOM_LIMITS.name);
  if (!name) problems.push("Give the set a name.");
  const cats = Array.isArray(x.categories) ? x.categories : [];
  if (cats.length < 1) problems.push("Add at least one category.");
  if (cats.length > CUSTOM_LIMITS.categories) problems.push(`A set can have up to ${CUSTOM_LIMITS.categories} categories.`);
  const categories: Category[] = cats.slice(0, CUSTOM_LIMITS.categories).map((c, ci) => {
    const where = `Category ${ci + 1}`;
    const t = clean(c?.t, CUSTOM_LIMITS.title);
    if (!t) problems.push(`${where}: give it a name.`);
    const qs = Array.isArray(c?.q) ? c.q : [];
    const q = POINTS.map((_, r) => {
      const row = Array.isArray(qs[r]) ? qs[r] : [];
      const at = `${t || where}, ${tierName(r)}`;
      const question = clean(row[0], CUSTOM_LIMITS.question);
      const answer = clean(row[1], CUSTOM_LIMITS.answer);
      const note = clean(row[2], CUSTOM_LIMITS.note);
      const pic = typeof row[3] === "string" && row[3].trim() ? row[3].trim() : undefined;
      if (!question && !pic) problems.push(`${at}: the question is empty.`);
      if (!answer) problems.push(`${at}: the answer is empty.`);
      if (pic !== undefined && !isPicture(pic)) problems.push(`${at}: the picture must be an upload or an https link.`);
      const out: Question = [question, answer, note];
      if (pic !== undefined && isPicture(pic)) out.push(pic);
      return out;
    });
    return { t, s: clean(c?.s, CUSTOM_LIMITS.subtitle), q };
  });
  const dup = duplicateTitle(categories);
  if (dup) problems.push(`Two categories are both called "${dup}". Give each its own name.`);
  return problems.length ? { ok: false, problems } : { ok: true, set: { name, categories } };
}

/** A category name used twice, ignoring case, or null. Spreadsheets tell categories apart by name. */
export function duplicateTitle(categories: { t: string }[]): string | null {
  const seen = new Set<string>();
  for (const c of categories) {
    const k = c.t.trim().toLowerCase();
    if (!k) continue;
    if (seen.has(k)) return c.t.trim();
    seen.add(k);
  }
  return null;
}

// ---------- Spreadsheets (CSV) ----------

export const CSV_HEADER = ["category", "subtitle", "points", "question", "answer", "note", "picture"] as const;

/**
 * Reads CSV as exported by Google Sheets, Excel or Numbers: commas, quotes, and
 * line breaks inside quotes. With sep "\t" it reads cells copied from a spreadsheet.
 */
export function parseCsv(text: string, sep = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const blankRow = (r: string[]) => r.every((c) => c.trim() === "");

/** Plain CSV quoting, for text that is already safe. */
export const csvQuote = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

// A spreadsheet runs a cell that starts with one of these as a formula. A
// leading apostrophe makes it plain text there, and the import takes it off again.
// Text that already starts with apostrophes before such a character gets one more,
// so every value comes back exactly: "=x" goes out as "'=x", "'=x" as "''=x".
const FORMULA_START = /^'*[=+\-@\t\r]/;
const safeCell = (v: string) => (FORMULA_START.test(v) && !/^[+-]?\d+(\.\d+)?$/.test(v) ? `'${v}` : v);
/** Undo safeCell, for text read back from a spreadsheet. */
export const unsafeCell = (v: string) => (/^'+[=+\-@\t\r]/.test(v) ? v.slice(1) : v);
const csvCell = (v: string) => csvQuote(safeCell(v));

/** A set as CSV, one row per question, so it can be edited in a spreadsheet and imported again. */
export function setToCsv(set: CustomSet): string {
  const lines = [CSV_HEADER.join(",")];
  for (const c of set.categories) {
    c.q.forEach((q, r) => lines.push([c.t, r === 0 ? c.s : "", String(POINTS[r]), q[0], q[1], q[2] ?? "", q[3] ?? ""].map(csvCell).join(",")));
  }
  return lines.join("\r\n") + "\r\n";
}

/**
 * Turns CSV into a draft set for the editor, plus notes on anything that
 * didn't fit. Columns are matched by the header row, so their order doesn't
 * matter. Without a points column, each category's rows fill 200 to 1000 in order.
 */
export function csvToDraft(text: string, name = ""): { set: CustomSet; notes: string[] } {
  const notes: string[] = [];
  const all = parseCsv(text);
  const skip = all.findIndex((r) => !blankRow(r)); // blank lines before the header
  if (skip < 0) return { set: blankSet(1), notes: ["The file is empty."] };
  const rows = all.slice(skip);
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const ci = col("category"), qi = col("question"), ai = col("answer");
  if (ci < 0 || qi < 0 || ai < 0) {
    return { set: blankSet(1), notes: [`The first row needs the column names: ${CSV_HEADER.join(", ")}. Category, question and answer are needed; the rest are optional.`] };
  }
  const si = col("subtitle"), pi = col("points"), ni = col("note"), pici = col("picture");
  const order: string[] = [];
  const byCat = new Map<string, Category>();
  rows.slice(1).forEach((r, n) => {
    const line = skip + n + 2; // the row number a spreadsheet shows
    if (blankRow(r)) return;
    r = r.map(unsafeCell);
    const cat = (r[ci] ?? "").trim();
    if (!cat) { notes.push(`Row ${line}: no category, so it was left out.`); return; }
    if (!byCat.has(cat)) {
      if (order.length >= CUSTOM_LIMITS.categories) { notes.push(`Row ${line}: only ${CUSTOM_LIMITS.categories} categories fit, so "${cat}" was left out.`); return; }
      byCat.set(cat, { t: cat.slice(0, CUSTOM_LIMITS.title), s: "", q: POINTS.map(() => ["", "", ""] as Question) });
      order.push(cat);
    }
    const c = byCat.get(cat)!;
    if (si >= 0 && (r[si] ?? "").trim() && !c.s) c.s = r[si].trim().slice(0, CUSTOM_LIMITS.subtitle);
    let tier = -1;
    if (pi >= 0 && (r[pi] ?? "").trim()) {
      const pts = Number((r[pi] ?? "").replace(/[^\d]/g, ""));
      tier = POINTS.indexOf(pts as (typeof POINTS)[number]);
      if (tier < 0) { notes.push(`Row ${line}: points must be one of ${POINTS.join(", ")}, so it was left out.`); return; }
    } else {
      tier = c.q.findIndex((q) => !q[0] && !q[1]);
      if (tier < 0) { notes.push(`Row ${line}: "${cat}" already has 5 questions, so it was left out.`); return; }
    }
    if (c.q[tier][0] || c.q[tier][1]) notes.push(`Row ${line}: "${cat}" already had a ${POINTS[tier]}-point question, so this one replaced it.`);
    const q: Question = [(r[qi] ?? "").trim(), (r[ai] ?? "").trim(), ni >= 0 ? (r[ni] ?? "").trim() : ""];
    const pic = pici >= 0 ? (r[pici] ?? "").trim() : "";
    if (pic) {
      if (isPicture(pic)) q.push(pic);
      else notes.push(`Row ${line}: the picture needs to be an https link, so it was left out.`);
    }
    c.q[tier] = q;
  });
  const categories = order.map((k) => byCat.get(k)!);
  for (const c of categories) {
    const missing = c.q.map((q, r) => (!q[0] && !q[1] ? POINTS[r] : null)).filter((x) => x !== null);
    if (missing.length) notes.push(`"${c.t}" has no question for ${missing.join(", ")} points yet.`);
  }
  return { set: { name, categories: categories.length ? categories : [blankCategory()] }, notes };
}

/**
 * Cells copied from a spreadsheet arrive separated by tabs, with a cell that has
 * a line break or quote wrapped in quotes. Turn them into CSV. CSV passes through.
 */
export function tabsToCsv(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  if (!first.includes("\t")) return text;
  return parseCsv(text, "\t").map((row) => row.map(csvQuote).join(",")).join("\n");
}
