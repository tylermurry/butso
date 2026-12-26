import dice from "./content/dice.json";
import cards from "./content/cards.json";
export { dice, cards };
export const faces = dice.flatMap((d) => d.faces);
export const colors = ["Coral", "Sky", "Mint", "Gold", "Lilac", "Rose"];
export const paint = [
  "#ff9680",
  "#86d7ff",
  "#8aebbc",
  "#ffcf60",
  "#ceb3ff",
  "#ffacd7",
];
export type Entry = {
  die: number;
  face: number;
  link: string;
  player: number;
  round: number;
  clears: number[];
};
export type Story = {
  id: string;
  players: string[];
  row: Entry[];
  cards: number[];
  title: string;
  date: number;
};
export type Game = Omit<Story, "title" | "date"> & {
  seed: number;
  phase: "deal" | "roundRoll" | "butsoRoll" | "pick" | "tell" | "finale";
  round: number;
  turn: number;
  tray: number[];
  results: number[];
  rest: number[];
  seen: number[];
  recent: number[];
  discard: number[];
  avoid: number[];
  link: string;
  pick: number;
  pending: number[];
};
export type Action =
  | {
      type: "swap" | "begin" | "pick" | "clear" | "done" | "undoClear";
      id?: number;
    }
  | { type: "settle"; values: number[] };
export function random(seed: number) {
  let x = (seed + 0x6d2b79f5) | 0;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
function next(g: Game) {
  return random((g.seed = (g.seed + 0x6d2b79f5) | 0));
}
function deal(g: Game, slot: number) {
  const options = cards.filter(
    (c) =>
      (slot === 2
        ? c.kind === "ending"
        : c.kind === "moment" && c.group !== cards[g.cards[1 - slot]]?.group) &&
      !g.cards.includes(c.id) &&
      !g.discard.includes(c.id),
  );
  const fresh = options.filter((c) => !g.avoid.includes(c.id));
  const list = fresh.length ? fresh : options;
  if (!list.length) return false;
  if (g.cards[slot] != null) g.discard = [...g.discard, g.cards[slot]];
  g.cards = [...g.cards];
  g.cards[slot] = list[Math.floor(next(g) * list.length)].id;
  return true;
}
export function start(
  players: string[],
  id: string,
  seed: number,
  avoid: number[] = [],
  recent: number[] = [],
): Game {
  const g: Game = {
    players,
    id,
    seed,
    avoid,
    recent,
    phase: "deal",
    round: 1,
    turn: 0,
    tray: [],
    results: [],
    row: [],
    rest: [],
    seen: [],
    discard: [],
    cards: [],
    link: "",
    pick: -1,
    pending: [],
  };
  for (let i = 0; i < 3; i++) deal(g, i);
  return g;
}
export function choose(g: Game) {
  const used = new Set(g.row.map((e) => e.die));
  const pool = dice
    .map((d, i) => ({
      i,
      f: d.family,
      key: -Math.log(1 - next(g)) / (g.recent.includes(i) ? 0.35 : 1),
    }))
    .filter((d) => !used.has(d.i))
    .sort((a, b) => a.key - b.key);
  const count = g.players.length + 2;
  for (let level = 0; level <= 4; level++) {
    const available = pool.filter((d) => level > 0 || !g.rest.includes(d.i));
    const who = available.find((d) => ["who", "creature"].includes(d.f));
    const force = available.find((d) => ["force", "heart"].includes(d.f));
    if ((!who && level < 4) || (!force && level < 3)) continue;
    const selected: typeof pool = [];
    for (const d of [who, force, ...available]) {
      if (
        !d ||
        selected.includes(d) ||
        (level < 2 && selected.filter((s) => s.f === d.f).length >= 2)
      )
        continue;
      selected.push(d);
      if (selected.length === count) break;
    }
    if (selected.length >= Math.min(count, pool.length) && selected.length) {
      const offset = Math.floor(next(g) * selected.length);
      return [...selected.slice(offset), ...selected.slice(0, offset)].map(
        (d) => d.i,
      );
    }
  }
  return [];
}
export const seat = (g: Game) => (g.round - 1 + g.turn) % g.players.length;
export const cleared = (g: Game) => [
  ...g.row.flatMap((e) => e.clears),
  ...g.pending,
];
export function reason(g: Game, id: number) {
  if (cleared(g).includes(id)) return "Already cleared";
  if (id === g.cards[2] && cleared(g).length < 2)
    return "Clear both Moments first.";
  if (
    g.round < 6 &&
    (g.pending.length ||
      g.row.some((e) => e.round === g.round && e.clears.length))
  )
    return "One card per round.";
  if (g.phase !== "tell") return "Pick a die before clearing a card.";
  return "";
}
function round(g: Game) {
  g.phase = "roundRoll";
  g.rest = g.tray;
  g.tray = choose(g);
  g.results = [];
  g.seen = [...new Set([...g.seen, ...g.tray])];
}
export function reduce(old: Game, a: Action): Game {
  const g = { ...old },
    p = g.phase,
    id = "id" in a ? (a.id ?? -1) : -1;
  switch (a.type) {
    case "swap":
      if (
        p !== "deal" ||
        !g.cards.includes(id) ||
        !deal(g, g.cards.indexOf(id))
      )
        return old;
      break;
    case "begin":
      if (p !== "deal") return old;
      round(g);
      break;
    case "settle": {
      const v = a.values;
      if (!v.every((n) => Number.isInteger(n) && n >= 0 && n < 6)) return old;
      if (p === "roundRoll" && v.length === g.tray.length) {
        g.results = g.tray.map((d, i) => d * 6 + v[i]);
        g.phase = g.row.length ? "butsoRoll" : "pick";
      } else if (p === "butsoRoll" && v.length === 1) {
        g.link = v[0] % 2 ? "BUT" : "SO";
        g.phase = "pick";
      } else return old;
      break;
    }
    case "pick":
      if (
        !["tell", "pick"].includes(p) ||
        !g.tray.includes(id) ||
        g.pick === id
      )
        return old;
      g.pick = id;
      g.phase = "tell";
      break;
    case "undoClear":
      if (p !== "tell" || !g.pending.includes(id)) return old;
      g.pending = g.pending.filter((c) => c !== id);
      break;
    case "clear":
      if (!g.cards.includes(id) || reason(g, id)) return old;
      g.pending = [...g.pending, id];
      if (id !== g.cards[2]) break;
    // The ending commits the current turn immediately.
    case "done": {
      if (p !== "tell") return old;
      const i = g.tray.indexOf(g.pick);
      g.row = [
        ...g.row,
        {
          die: g.pick,
          face: g.results[i],
          link: g.link,
          round: g.round,
          player: seat(g),
          clears: g.pending,
        },
      ];
      g.tray = g.tray.filter((d) => d !== g.pick);
      g.results = g.results.filter((_, j) => j !== i);
      g.pending = [];
      g.pick = -1;
      g.link = "";
      if (a.type === "clear") {
        g.phase = "finale";
        break;
      }
      if (!g.tray.length) return old;
      if (++g.turn === g.players.length) {
        g.turn = 0;
        g.round++;
        round(g);
      } else g.phase = "butsoRoll";
      break;
    }
  }
  return g;
}
