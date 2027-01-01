import { expect, test } from "bun:test";
import { parseRoute } from "../src/router";

test("routes", () => {
  expect(parseRoute("/")).toEqual({ view: "home" });
  expect(parseRoute("/tv")).toEqual({ view: "tvjoin" });
  expect(parseRoute("/tv/")).toEqual({ view: "tvjoin" });
  expect(parseRoute("/tv/abcd")).toEqual({ view: "tv", code: "ABCD" });
  expect(parseRoute("/play/WXYZ")).toEqual({ view: "play", code: "WXYZ" });
  expect(parseRoute("/host/AB")).toEqual({ view: "home" });
});
