import { expect, test } from "bun:test";

// A stand-in for the browser's localStorage.
const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
const { editKeyFor, forgetMySet, mySets, rememberSet } = await import("../src/customSets");

test("edit keys kept in the older format survive the list being rewritten", () => {
  mem.clear();
  mem.set("mq-my-sets", JSON.stringify([{ code: "AAAAAA", name: "Old one", editKey: "k-old" }, { code: "BBBBBB", name: "Old two", editKey: "k-two" }]));
  rememberSet({ code: "CCCCCC", name: "New", editKey: "k-new" });
  expect(editKeyFor("AAAAAA")).toBe("k-old");
  expect(editKeyFor("CCCCCC")).toBe("k-new");
  forgetMySet("AAAAAA");
  expect(editKeyFor("BBBBBB")).toBe("k-two");
  expect(JSON.parse(mem.get("mq-my-sets")!).some((s: { editKey?: string }) => s.editKey)).toBe(false);
});

test("the 51st set doesn't take an older set's edit key with it", () => {
  mem.clear();
  for (let i = 0; i < 51; i++) rememberSet({ code: `S${String(i).padStart(5, "0")}`.replace(/\d/g, (d) => "ABCDEFGHJK"[+d]), name: `Set ${i}`, editKey: `key-${i}` });
  expect(mySets()).toHaveLength(50);
  expect(editKeyFor("SAAAAA")).toBe("key-0");
});
