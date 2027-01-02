import { useEffect, useRef, useState } from "react";
import { POINTS, type Category, type Question } from "../../shared/questions";
import { CUSTOM_LIMITS, blankCategory, blankSet, checkSet, csvToDraft, duplicateTitle, isPicture, setToCsv, tabsToCsv, type CustomSet } from "../../shared/custom";
import { deleteSet, editKeyFor, fetchSet, forgetSet, rememberSet, saveSet, uploadImage } from "../customSets";
import { store } from "../storage";

const DRAFT = "mq-draft";
/** Where unsaved work is kept: one place for a new set, and one per saved set's code. */
const draftKey = (code?: string) => (code ? `${DRAFT}-${code}` : DRAFT);

// Each category column gets an id that stays with it when columns move, so a
// picture that finishes uploading lands in the column it was added to.
let nextId = 1;
const newIds = (n: number) => Array.from({ length: n }, () => nextId++);
type Doc = { set: CustomSet; ids: number[] };
const docOf = (set: CustomSet): Doc => ({ set, ids: newIds(set.categories.length) });

/** The set code in the address, if the page is at /make/CODE. */
const codeInUrl = () => /^\/make\/([A-Z]{6})$/.exec(location.pathname)?.[1];

function loadDraft(key = DRAFT): CustomSet | null {
  try { const d = JSON.parse(store.get(key) ?? "null"); return d && Array.isArray(d.categories) ? d : null; } catch { return null; }
}

/**
 * Make or edit a question set, laid out like the board: one column per
 * category, one card per tier. A spreadsheet can fill it first. Saving gives
 * a 6-letter code the host types in the lobby.
 */
export function Make({ code }: { code?: string }) {
  // The set's code once it's saved. It changes after the first save, or after saving a copy.
  const [setCode, setSetCode] = useState(code);
  const editKey = setCode ? editKeyFor(setCode) : undefined;
  const mine = setCode && editKey ? { code: setCode, editKey } : undefined;
  const [doc, setDoc] = useState<Doc>(() => docOf(code ? blankSet() : loadDraft() ?? blankSet()));
  const { set, ids } = doc;
  // Counts every change, so a save can tell whether more edits came in while it ran.
  const rev = useRef(0);
  // Only an editor that started on a new set owns the saved new-set draft.
  const ownsDraft = useRef(!code);
  const [loading, setLoading] = useState(!!code);
  const [loadErr, setLoadErr] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ code: string; copy: boolean; behind?: boolean } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [paste, setPaste] = useState<string | null>(null);
  const [delArmed, setDelArmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!code) return;
    fetchSet(code).then((s) => {
      setLoading(false);
      if (!s) { setLoadErr(`There's no question set with the code ${code}.`); return; }
      // Unsaved changes from last time on this browser win over the saved copy.
      const unsaved = loadDraft(draftKey(code));
      if (unsaved) {
        setDoc(docOf(unsaved));
        setDirty(true);
        setNotes(["Brought back changes you hadn't saved yet. Save to keep them."]);
      } else setDoc(docOf(structuredClone(s)));
    });
  }, [code]);

  // Keep unsaved work safe across a refresh, for a new set and a saved one alike. The address
  // moves to /make/CODE only once the work is safely stored under that code, so a refresh always
  // finds the newest draft; until then it's written where the current address looks for it.
  useEffect(() => {
    if (!dirty) return;
    const onCode = !!setCode && location.pathname === `/make/${setCode}`;
    const text = JSON.stringify(set);
    if (setCode && !onCode) {
      store.set(draftKey(setCode), text);
      if (store.get(draftKey(setCode)) === text) {
        history.replaceState(null, "", `/make/${setCode}`);
        if (ownsDraft.current) { store.del(DRAFT); ownsDraft.current = false; }
        return;
      }
      store.set(draftKey(codeInUrl()), text);
      return;
    }
    store.set(draftKey(setCode), text);
  }, [set, setCode, dirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (f: (s: CustomSet, ids: number[]) => void) => {
    setDoc((old) => { const s = structuredClone(old.set); const ids = [...old.ids]; f(s, ids); return { set: s, ids }; });
    rev.current++;
    setDirty(true);
    setSaved(null);
  };
  /** Change one card, found by its column's id. Does nothing if that column was removed. */
  const setQ = (id: number, r: number, i: number, v: string | undefined) => change((s, ids) => {
    const ci = ids.indexOf(id);
    if (ci < 0) return;
    const q = [...s.categories[ci].q[r]] as Question;
    if (i === 3) { if (v) q[3] = v; else q.length = 3; } else q[i] = v ?? "";
    s.categories[ci].q[r] = q;
  });
  const onCat = (id: number, f: (s: CustomSet, ci: number, ids: number[]) => void) => change((s, ids) => {
    const ci = ids.indexOf(id);
    if (ci >= 0) f(s, ci, ids);
  });

  const importCsv = (text: string) => {
    const { set: draft, notes } = csvToDraft(text, set.name);
    setDoc(docOf(draft));
    rev.current++;
    setNotes(notes.length ? notes : ["Imported. Check the board below, then save."]);
    setProblems([]);
    setDirty(true);
    setSaved(null);
    setPaste(null);
  };

  const download = () => {
    const dup = duplicateTitle(set.categories);
    if (dup) { setProblems([`Two categories are both called "${dup}". Give each its own name first, so the spreadsheet keeps them apart.`]); return; }
    const blob = new Blob([setToCsv(set)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(set.name || "questions").replace(/[^\w-]+/g, "-")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const save = async () => {
    const checked = checkSet(set);
    if (!checked.ok) { setProblems(checked.problems); return; }
    setSaving(true);
    setProblems([]);
    const sent = rev.current;
    const r = await saveSet(checked.set, mine?.code, mine?.editKey);
    setSaving(false);
    if (!r.ok) { setProblems(r.problems); return; }
    forgetSet(r.code);
    rememberSet({ code: r.code, name: checked.set.name, ...(r.editKey ? { editKey: r.editKey } : {}) });
    const upToDate = rev.current === sent; // no edits came in while it saved
    if (upToDate) {
      // Nothing unsaved is left, so every draft of this set can go and the address can move now.
      setDirty(false);
      store.del(draftKey(r.code));
      if (setCode) store.del(draftKey(setCode));
      if (ownsDraft.current) { store.del(DRAFT); ownsDraft.current = false; }
      if (r.code !== setCode) history.replaceState(null, "", `/make/${r.code}`); // a refresh reopens this set
    }
    // With edits still unsaved, the draft effect moves them under the new code, then the address.
    setSaved({ code: r.code, copy: !!setCode && r.code !== setCode, behind: !upToDate });
    if (r.code !== setCode) setSetCode(r.code);
  };

  const remove = async () => {
    if (!mine) return;
    if (!delArmed) { setDelArmed(true); setTimeout(() => setDelArmed(false), 5000); return; }
    setDeleting(true);
    const r = await deleteSet(mine.code, mine.editKey);
    setDeleting(false);
    setDelArmed(false);
    if (!r.ok) { setProblems([r.message]); return; }
    setDirty(false);
    store.del(draftKey(mine.code));
    setDeleted(mine.code);
  };

  if (deleted) {
    return (
      <main className="make">
        <h1>Set deleted</h1>
        <p className="note">The set {deleted} and its pictures are gone from the server, and its code no longer works. A game already playing it keeps its questions until the host picks another board.</p>
        <a className="hb pri" href="/make">Start a new set</a>
      </main>
    );
  }
  if (loading) return <main className="make"><p className="note">Loading the set…</p></main>;
  if (loadErr) return <main className="make"><h1>Make a question set</h1><p className="err">{loadErr}</p><a className="hb pri" href="/make">Start a new set</a></main>;

  const count = set.categories.reduce((n, c) => n + c.q.filter((q) => q[0] || q[3]).length, 0);
  return (
    <main className="make">
      <header className="maketop">
        <h1>{setCode ? "Edit question set" : "Make a question set"}</h1>
        <p className="note">
          Up to {CUSTOM_LIMITS.categories} categories, each with one question for every tier. Points and sips work like the built-in sets:
          200 is 1 sip, 400 and 600 are 2, 800 and 1000 are 3.
          {setCode && !mine && " You didn't make this set on this browser, so saving makes your own copy with a new code."}
        </p>
        <div className="row wrap">
          <input className="setname" value={set.name} maxLength={CUSTOM_LIMITS.name} placeholder="Name your set, like Office Party 2027" aria-label="Set name" onChange={(e) => change((s) => { s.name = e.target.value; })} />
          <button className="hb" onClick={() => file.current?.click()}>Import a spreadsheet</button>
          <button className="hb" onClick={() => setPaste(paste === null ? "" : null)}>Paste from a spreadsheet</button>
          <button className="hb" onClick={download}>Download as spreadsheet</button>
          <button className="hb pri" onClick={save} disabled={saving || deleting}>{saving ? "Saving…" : setCode && !mine ? "Save my copy" : "Save"}</button>
          {mine && (
            <button className={`hb danger${delArmed ? " arm" : ""}`} onClick={remove} disabled={saving || deleting}>
              {deleting ? "Deleting…" : delArmed ? "Tap again to delete for good" : "Delete this set"}
            </button>
          )}
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) importCsv(await f.text());
          }} />
        </div>
        {paste !== null && (
          <div className="pastebox">
            <p className="note">Copy the cells from Google Sheets or Excel, or paste CSV. The first row needs the column names: category, subtitle, points, question, answer, note, picture.</p>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={6} aria-label="Pasted spreadsheet" />
            <div className="row"><button className="hb pri" onClick={() => importCsv(tabsToCsv(paste))} disabled={!paste.trim()}>Fill the board</button></div>
          </div>
        )}
        {saved && (
          <div className="savedbox" role="status">
            <p>Saved{saved.copy ? " as your own copy" : ""}. Your set code is <b className="bigcode">{saved.code}</b></p>
            <p className="note">In your room's lobby, type this code under Your own questions and press Play this set. Friends can use the same code to play it or make their own copy.</p>
            {saved.behind && <p className="err">You changed something while it was saving. Press Save again to keep those changes.</p>}
          </div>
        )}
        {problems.length > 0 && (
          <div className="problems" role="alert">
            <p><b>Fix these before saving:</b></p>
            <ul>{problems.slice(0, 12).map((p, i) => <li key={i}>{p}</li>)}</ul>
            {problems.length > 12 && <p className="note">…and {problems.length - 12} more.</p>}
          </div>
        )}
        {notes.length > 0 && (
          <div className="notes">
            <ul>{notes.slice(0, 12).map((p, i) => <li key={i}>{p}</li>)}</ul>
            {notes.length > 12 && <p className="note">…and {notes.length - 12} more.</p>}
          </div>
        )}
        <p className="note">{count} of {set.categories.length * POINTS.length} questions filled in.</p>
      </header>

      <div className="makegrid" style={{ "--cols": set.categories.length + (set.categories.length < CUSTOM_LIMITS.categories ? 1 : 0) } as React.CSSProperties}>
        {set.categories.map((c, ci) => {
          const id = ids[ci];
          return (
            <CategoryColumn key={id} c={c} ci={ci} total={set.categories.length}
              onTitle={(v) => onCat(id, (s, i) => { s.categories[i].t = v; })}
              onSub={(v) => onCat(id, (s, i) => { s.categories[i].s = v; })}
              onRemove={() => onCat(id, (s, i, ids) => { s.categories.splice(i, 1); ids.splice(i, 1); })}
              onMove={(d) => onCat(id, (s, i, ids) => {
                const to = i + d;
                if (to < 0 || to >= s.categories.length) return;
                const [x] = s.categories.splice(i, 1); s.categories.splice(to, 0, x);
                const [y] = ids.splice(i, 1); ids.splice(to, 0, y);
              })}
              setQ={(r, i, v) => setQ(id, r, i, v)} />
          );
        })}
        {set.categories.length < CUSTOM_LIMITS.categories && (
          <button className="addcat" onClick={() => change((s, ids) => { s.categories.push(blankCategory()); ids.push(...newIds(1)); })}>+ Add a category</button>
        )}
      </div>
    </main>
  );
}

function CategoryColumn({ c, ci, total, onTitle, onSub, onRemove, onMove, setQ }: {
  c: Category; ci: number; total: number;
  onTitle: (v: string) => void; onSub: (v: string) => void; onRemove: () => void; onMove: (d: -1 | 1) => void;
  setQ: (r: number, i: number, v: string | undefined) => void;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <section className="makecol" aria-label={`Category ${ci + 1}`}>
      <div className="makecat">
        <input value={c.t} maxLength={CUSTOM_LIMITS.title} placeholder={`Category ${ci + 1} name`} aria-label={`Category ${ci + 1} name`} onChange={(e) => onTitle(e.target.value)} />
        <input value={c.s} maxLength={CUSTOM_LIMITS.subtitle} placeholder="Subtitle (optional)" aria-label={`Category ${ci + 1} subtitle`} onChange={(e) => onSub(e.target.value)} />
        <div className="row small">
          <button disabled={ci === 0} onClick={() => onMove(-1)} aria-label="Move left">←</button>
          <button disabled={ci === total - 1} onClick={() => onMove(1)} aria-label="Move right">→</button>
          <button disabled={total <= 1} className={armed ? "arm" : ""} onClick={() => { if (armed) onRemove(); else { setArmed(true); setTimeout(() => setArmed(false), 4000); } }}>{armed ? "Sure?" : "Remove"}</button>
        </div>
      </div>
      {POINTS.map((pts, r) => <TierCard key={r} pts={pts} q={c.q[r]} onChange={(i, v) => setQ(r, i, v)} />)}
    </section>
  );
}

function TierCard({ pts, q, onChange }: { pts: number; q: Question; onChange: (i: number, v: string | undefined) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const pic = useRef<HTMLInputElement>(null);
  const empty = !q[0] && !q[3];
  return (
    <div className={`maketile${empty || !q[1] ? " todo" : ""}`}>
      <b className="pts">{pts}</b>
      <textarea value={q[0]} rows={3} maxLength={CUSTOM_LIMITS.question} placeholder="Question" aria-label={`${pts} points question`} onChange={(e) => onChange(0, e.target.value)} />
      <input value={q[1]} maxLength={CUSTOM_LIMITS.answer} placeholder="Answer" aria-label={`${pts} points answer`} onChange={(e) => onChange(1, e.target.value)} />
      <input value={q[2] ?? ""} maxLength={CUSTOM_LIMITS.note} placeholder="Note shown with the answer (optional)" aria-label={`${pts} points note`} onChange={(e) => onChange(2, e.target.value)} />
      {q[3] ? (
        <div className="picrow">
          <img src={q[3]} alt="" />
          <button className="hb small" onClick={() => onChange(3, undefined)}>Remove picture</button>
        </div>
      ) : (
        <div className="picrow">
          <button className="hb small" disabled={busy} onClick={() => pic.current?.click()}>{busy ? "Uploading…" : "Add a picture"}</button>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="or paste an https link" aria-label={`${pts} points picture link`}
            onBlur={() => { if (!link.trim()) return; if (isPicture(link.trim())) { onChange(3, link.trim()); setLink(""); setErr(""); } else setErr("Picture links need to start with https://"); }} />
          <input ref={pic} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true); setErr("");
            const r = await uploadImage(f);
            setBusy(false);
            if (r.ok) onChange(3, r.url); else setErr(r.message);
          }} />
        </div>
      )}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
