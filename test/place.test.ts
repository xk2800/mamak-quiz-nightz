import { expect, test } from "bun:test";
import { placeLine } from "../src/place";

const p = (id: string, name: string, score: number) => ({ id, name, score, sips: 0, connected: true, manual: false });
const all = [p("a", "Aina", 600), p("b", "Ben", 400), p("c", "Chen", 400), p("d", "Devi", 0)];

test("phones say where each player stands", () => {
  expect(placeLine(all, "a")).toBe("Leading by 200");
  expect(placeLine(all, "b")).toBe("Joint 2nd, 200 behind Aina");
  expect(placeLine(all, "d")).toBe("4th, 400 behind Ben");
  expect(placeLine([p("a", "Aina", 200), p("b", "Ben", 200), p("c", "Chen", 0)], "a")).toBe("Joint 1st with Ben");
  expect(placeLine([p("a", "Aina", 0), p("b", "Ben", 0)], "a")).toBe("Everyone is level");
  expect(placeLine([p("a", "Aina", 100)], "a")).toBe("");
  expect(placeLine(all, "zzz")).toBe("");
});
