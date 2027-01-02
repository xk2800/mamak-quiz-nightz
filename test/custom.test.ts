import { expect, test } from "bun:test";
import { blankSet, checkSet, csvToDraft, isPicture, parseCsv, setToCsv, type CustomSet } from "../shared/custom";
import { tabsToCsv } from "../src/views/Make";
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
