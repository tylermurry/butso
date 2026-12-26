import { it, expect } from "vitest";
import {
  colors,
  random,
  start,
  reduce,
  seat,
  reason,
  dice,
  cards,
} from "./engine";
import { orientation, top } from "./physics";
import assert from "node:assert/strict";
it("simulates 10,000 complete stories for each group size", () => {
  for (let n = 2; n <= 6; n++)
    for (let i = 0; i < 10000; i++) {
      let g = start(colors.slice(0, n), "id", i);
      assert.notEqual(cards[g.cards[0]].group, cards[g.cards[1]].group);
      g = reduce(g, { type: "begin" });
      const used = new Set<number>();
      let goal = 0;
      while (g.phase !== "finale") {
        assert(g.round <= 7);
        if (g.phase === "roundRoll") {
          assert.equal(g.tray.length, n + 2);
          assert.equal(new Set(g.tray).size, n + 2);
          assert(!g.tray.some((d) => used.has(d) || g.rest.includes(d)));
          const families = g.tray.map((d) => dice[d].family);
          assert(families.some((f) => f === "who" || f === "creature"));
          assert(families.some((f) => f === "force" || f === "heart"));
          assert(
            families.every((f) => families.filter((a) => a === f).length <= 2),
          );
          g = reduce(g, {
            type: "settle",
            values: g.tray.map((d) => (d + i) % 6),
          });
        }
        if (g.row.length) {
          assert.equal(g.phase, "butsoRoll");
          g = reduce(g, { type: "settle", values: [i % 6] });
        }
        assert.equal(g.phase, "pick");
        assert.equal(!!g.link, !!g.row.length);
        const id = g.tray[0];
        used.add(id);
        assert.equal(seat(g), (g.round - 1 + g.turn) % n);
        g = reduce(g, { type: "pick", id });
        if (goal < 2)
          assert.equal(reduce(g, { type: "clear", id: g.cards[2] }), g);
        if (g.round >= (i % 6) + 1 && g.turn === i % n) {
          while (goal < 3 && !reason(g, g.cards[goal])) {
            g = reduce(g, { type: "clear", id: g.cards[goal++] });
            if (g.round < 6 && goal < 3)
              assert.equal(reduce(g, { type: "clear", id: g.cards[goal] }), g);
          }
        }
        if (g.phase === "tell") g = reduce(g, { type: "done" });
      }
      assert.equal(goal, 3);
    }
}, 120000);
it("repeats the same decisions from the same settled snapshot", () => {
  const g = start(colors.slice(0, 2), "id", 321);
  const s = reduce(g, { type: "swap", id: g.cards[0] });
  expect(s.cards).not.toContain(g.cards[0]);
  const p = reduce(reduce(s, { type: "begin" }), {
    type: "settle",
    values: [0, 1, 2, 3],
  });
  const commit = () =>
    reduce(reduce(p, { type: "pick", id: p.tray[2] }), { type: "done" });
  expect(commit()).toEqual(commit());
  expect(p.row).toHaveLength(0);
});
it("samples 60,000 uniform rotations through the face reader at alpha .01", () => {
  const counts = [0, 0, 0, 0, 0, 0];
  let seed = 92;
  for (let i = 0; i < 60000; i++)
    counts[top(orientation(() => random((seed += 0x6d2b79f5)))).index]++;
  expect(counts.reduce((s, n) => s + (n - 10000) ** 2 / 10000, 0)).toBeLessThan(
    15.086,
  );
});
