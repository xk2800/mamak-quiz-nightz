import { expect, test } from "bun:test";
import { formatClock } from "../src/components/Clock";
import { ranked, winnerLine } from "../src/components/FinalScores";

test("the game clock reads as minutes and seconds, with hours past an hour", () => {
  expect(formatClock(30 * 60_000)).toBe("30:00");
  expect(formatClock(59_001)).toBe("1:00");
  expect(formatClock(9_000)).toBe("0:09");
  expect(formatClock(0)).toBe("0:00");
  expect(formatClock(90 * 60_000 + 5_000)).toBe("1:30:05");
});

test("the final scoreboard names the winner, or everyone tied at the top", () => {
  const p = (id: string, score: number) => ({ id, name: id, score, sips: 0, connected: true, manual: false });
  expect(winnerLine([p("Aina", 800), p("Ben", 1200)])).toBe("Ben wins with 1200 points!");
  expect(winnerLine([p("Aina", 600), p("Ben", 600), p("Chong", 200)])).toBe("It's a tie: Aina and Ben with 600 points!");
  expect(winnerLine([])).toBe("Nobody played this time.");
  expect(ranked([p("Aina", 200), p("Ben", 1000), p("Chong", 200)]).map((x) => x.id)).toEqual(["Ben", "Aina", "Chong"]);
});
