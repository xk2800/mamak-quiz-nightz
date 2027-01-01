import { expect, test } from "bun:test";
import { soundStatus } from "../src/components/SoundCheck";

const s = (p: Partial<{ on: boolean; tvs: number; tvReady: number }>) => ({ on: true, volume: 0.7, tvs: 1, tvReady: 1, test: 0, ...p });

test("the sound check says what's wrong, most important first", () => {
  expect(soundStatus(s({ on: false })).tone).toBe("bad");
  expect(soundStatus(s({ tvs: 0, tvReady: 0 })).text).toContain("No TV screen is open");
  expect(soundStatus(s({ tvReady: 0 })).text).toContain("Sound isn't on yet on the TV");
  expect(soundStatus(s({ tvs: 3, tvReady: 1 })).text).toContain("2 of 3 TV screens");
  expect(soundStatus(s({})).tone).toBe("ok");
});
