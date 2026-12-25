import assert from "node:assert/strict";
import { test } from "node:test";
import { CASES } from "../eval/cases.js";
import { CASES as FRESH } from "../eval/fresh.js";
import { score, toMessages } from "../src/evaluate.js";
import type { Item } from "../src/types.js";

const item = (messageId: string, type: Item["type"], status: Item["status"] = "open") => ({ type, status, source: { messageId } }) as Item;

test("counts found, missed, extra, wrong type and wrong status", () => {
  const s = score(
    [
      [1, "10:00", "A", "gm"],
      [1, "10:01", "A", "bill bharna", { types: ["request"] }],
      [1, "10:02", "A", "kab?", { types: ["question"], done: true }],
      [1, "10:03", "B", "kar dunga", { types: ["promise"] }],
    ],
    [item("m1", "info"), item("m2", "date"), item("m3", "question")],
  );
  assert.deepEqual([s.expected, s.caught, s.typed, s.listed, s.correct], [3, 2, 1, 3, 2]);
  assert.deepEqual([s.missed.length, s.extra.length, s.wrongType.length, s.wrongStatus.length], [1, 1, 1, 1]);
});

test("there are enough test messages and every one becomes a dated message", () => {
  assert.ok(CASES.length >= 30 && FRESH.length >= 30);
  assert.ok(FRESH.every(([, , , text]) => !CASES.some((c) => c[3] === text)));
  assert.ok(toMessages(CASES).every((m) => /^2026-12-\d\dT\d\d:\d\d$/.test(m.at)));
});
