import dice from "./content/dice.json";
export { dice };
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
export type Link = "" | "AND" | "BUT";
export type Turn = {
  link: Link;
  pictures: number[];
  selected: number[];
  instruction: string;
};
export function draw(previous: number[] = []) {
  const pool = dice.map((_, i) => i).filter((i) => !previous.includes(i));
  return Array.from(
    { length: 5 },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
}
const help = {
  AND: [
    "Build on what just happened. What comes next?",
    "Give someone a new friend or a useful discovery.",
    "Take the story a little further. Where do they go?",
    "Add a surprising detail that helps the plan.",
  ],
  BUT: [
    "Change the plan. What suddenly goes wrong?",
    "Put an obstacle in their way. Can they get past it?",
    "Turn a friend into trouble or a problem into a surprise.",
    "Raise the stakes. What could they lose?",
  ],
  "": ["Start the story with one or more pictures."],
};
export function settle(ids: number[], values: number[]): Turn {
  const link = values.length === 5 ? "" : values[5] % 2 ? "BUT" : "AND";
  const options = help[link];
  return {
    link,
    pictures: ids.slice(0, 5).map((d, i) => 6 * d + values[i]),
    selected: [],
    instruction: options[Math.floor(Math.random() * options.length)],
  };
}
