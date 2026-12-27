import { it, expect } from "vitest";
import { orientation, top } from "./physics";
import { faces, draw, settle } from "./engine";
import { prompts, ideaDeck } from "./ideas";
it("rolls five new dice forever and adds a balanced connector after the opening", () => {
  let ids = draw();
  for (let i = 0; i < 600; i++) {
    const next = draw(ids);
    expect(new Set([...ids, ...next]).size).toBe(10);
    ids = next;
    const values = [0, 1, 2, 3, 4];
    if (i) values.push(i % 6);
    const t = settle(ids, values);
    expect(t.link).toBe(i ? (i % 2 ? "BUT" : "AND") : "");
    expect(t.pictures.map((id) => Math.floor(id / 6))).toEqual(ids);
  }
});
it("has three unique prompts in each direction per picture", () => {
  const all = faces.flatMap((f) => [
    ...prompts(f.id, "AND"),
    ...prompts(f.id, "BUT"),
  ]);
  expect(all.some((x) => x.includes("undefined"))).toBe(false);
  expect(new Set(all).size).toBe(2160);
});
it("opens on a combination for a multi-selection", () => {
  const t = settle([1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]);
  t.selected = t.pictures.slice(0, 2);
  const deck = ideaDeck(t);
  expect(deck[0].ids).toEqual(t.selected);
  expect(deck.every((i) => i.ids.every((id) => t.selected.includes(id)))).toBe(
    true,
  );
});
export function random(seed: number) {
  let x = (seed + 0x6d2b79f5) | 0;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
it("samples 60,000 uniform rotations through the face reader at alpha .01", () => {
  const counts = [0, 0, 0, 0, 0, 0];
  let seed = 92;
  for (let i = 0; i < 60000; i++)
    counts[top(orientation(() => random((seed += 0x6d2b79f5)))).index]++;
  expect(counts.reduce((s, n) => s + (n - 10000) ** 2 / 10000, 0)).toBeLessThan(
    15.086,
  );
});
