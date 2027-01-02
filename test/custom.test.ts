import { expect, test } from "bun:test";
import { blankSet, checkSet, csvToDraft, isPicture, parseCsv, setToCsv, tabsToCsv, type CustomSet } from "../shared/custom";
import { imageKind } from "../server/setStore";

const full = (): CustomSet => ({
  name: "Office Party",
  categories: [0, 1].map((ci) => ({
    t: `Cat ${ci + 1}`, s: ci === 0 ? "First one" : "",
    q: [0, 1, 2, 3, 4].map((r) => [`Q${ci}${r}, with "quotes"`, `A${ci}${r}`, r === 0 ? "note\nwith a line break" : ""] as [string, string, string]),
  })),
});

test("a complete set passes the check, and an empty one lists what's missing", () => {
  expect(checkSet(full()).ok).toBe(true);
  const bad = checkSet(blankSet(1));
  expect(bad.ok).toBe(false);
  if (!bad.ok) {
    expect(bad.problems).toContain("Give the set a name.");
    expect(bad.problems).toContain("Category 1: give it a name.");
    expect(bad.problems).toContain("Category 1, 600 points: the answer is empty.");
  }
  const tooMany = { name: "x", categories: Array.from({ length: 9 }, () => full().categories[0]) };
  expect(checkSet(tooMany).ok).toBe(false);
});

test("pictures must be an upload on this server or an https link", () => {
  expect(isPicture("/custom-img/0123456789abcdef0123.png")).toBe(true);
  expect(isPicture("https://example.com/cat.jpg")).toBe(true);
  expect(isPicture("http://example.com/cat.jpg")).toBe(false);
  expect(isPicture("javascript:alert(1)")).toBe(false);
  expect(isPicture("/custom-img/../../etc/passwd")).toBe(false);
  expect(isPicture("https://user:pw@example.com/a.png")).toBe(false);
});

test("a set goes out to CSV and comes back the same", () => {
  const set = full();
  const { set: back, notes } = csvToDraft(setToCsv(set), set.name);
  expect(notes).toEqual([]);
  expect(back).toEqual(set);
});

test("CSV import matches columns by name, fills tiers in order, and explains what it skipped", () => {
  const csv = [
    "Question,Answer,Category",
    "Who sits nearest the pantry?,Aina,Office",
    "Who brought durian?,Ben,Office",
    ",,",
    "No category here,x,",
  ].join("\n");
  const { set, notes } = csvToDraft(csv);
  expect(set.categories).toHaveLength(1);
  expect(set.categories[0].q[0]).toEqual(["Who sits nearest the pantry?", "Aina", ""]);
  expect(set.categories[0].q[1]).toEqual(["Who brought durian?", "Ben", ""]);
  expect(notes.some((n) => n.includes("Row 5: no category"))).toBe(true);
  expect(notes.some((n) => n.includes("no question for 600, 800, 1000 points"))).toBe(true);
  expect(csvToDraft("a,b\n1,2").notes[0]).toContain("The first row needs the column names");
  expect(csvToDraft("category,points,question,answer\nX,300,q,a").notes[0]).toContain("points must be one of");
});

test("CSV reading handles quotes, commas and line breaks inside cells", () => {
  expect(parseCsv('a,"b, c","d ""e""",\r\n"multi\nline",2\n')).toEqual([["a", "b, c", 'd "e"', ""], ["multi\nline", "2"]]);
  expect(tabsToCsv("category\tquestion\tanswer\nX\tWho, me?\tYes")).toBe('category,question,answer\nX,"Who, me?",Yes');
});

test("uploads are recognised by their first bytes", () => {
  expect(imageKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe("png");
  expect(imageKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
  expect(imageKind(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
});

test("exported text that looks like a formula stays plain text, and comes back unchanged", () => {
  const set = blankSet(1);
  set.name = "Tricky";
  set.categories[0].t = "=Maths";
  set.categories[0].q[0] = ["=1+1", "-5", "", ];
  set.categories[0].q[1] = ["@home?", "+60 12", ""];
  const csv = setToCsv(set);
  expect(csv).toContain("'=Maths");
  expect(csv).toContain("'=1+1");
  expect(csv).toContain(",-5,"); // a plain number is left alone
  expect(csv).toContain("'@home?");
  const back = csvToDraft(csv, "Tricky").set;
  expect(back.categories[0].t).toBe("=Maths");
  expect(back.categories[0].q[0].slice(0, 2)).toEqual(["=1+1", "-5"]);
  expect(back.categories[0].q[1].slice(0, 2)).toEqual(["@home?", "+60 12"]);
});

test("two categories with the same name are refused, so a spreadsheet can't merge them", () => {
  const set = blankSet(2);
  set.name = "Dupes";
  set.categories.forEach((c) => { c.t = "Food"; c.q = c.q.map(() => ["Q", "A", ""]); });
  set.categories[1].t = "food ";
  const r = checkSet(set);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.problems).toContain('Two categories are both called "food". Give each its own name.');
});

test("pasted cells keep a line break or quotes inside a quoted cell", () => {
  const csv = tabsToCsv('category\tquestion\tanswer\nX\t"Who\nnow?"\tYes\nX\t"Say ""hi"""\tOk');
  const { set } = csvToDraft(csv);
  expect(set.categories).toHaveLength(1);
  expect(set.categories[0].q[0].slice(0, 2)).toEqual(["Who\nnow?", "Yes"]);
  expect(set.categories[0].q[1].slice(0, 2)).toEqual(['Say "hi"', "Ok"]);
});

test("formula escaping round-trips text that already starts with an apostrophe", () => {
  const set = blankSet(2);
  set.name = "Quotes";
  set.categories[0].t = "=Food";
  set.categories[1].t = "'=Food";
  set.categories.forEach((c) => { c.q = c.q.map(() => ["Q", "A", ""]); });
  expect(checkSet(set).ok).toBe(true);
  const back = csvToDraft(setToCsv(set), "Quotes").set;
  expect(back.categories.map((c) => c.t)).toEqual(["=Food", "'=Food"]);
  expect(csvToDraft(setToCsv({ ...set, categories: [{ ...set.categories[0], t: "'hello" }] })).set.categories[0].t).toBe("'hello");
});
