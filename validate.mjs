import fs from "node:fs";
import dice from "./src/content/dice.json" with { type: "json" };
import cards from "./src/content/cards.json" with { type: "json" };
import assert from "node:assert/strict";
const faces = dice.flatMap((d) => d.faces);
function unique(list) {
  assert.equal(new Set(list).size, list.length);
}
unique(dice.map((d) => d.id));
unique(cards.map((c) => c.text));
unique(faces.map((f) => f.label));
unique(faces.map((f) => f.emoji));
assert(dice.every((d) => d.faces.length === 6));
assert(cards.every((c, i) => c.text.length <= 90 && c.id === i));
const pictures = faces.map(({ emoji, id, label }, i) => {
  assert(label.length <= 24 && id === i);
  const name = Array.from(
    emoji.includes("\u200d") ? emoji : emoji.replaceAll("\ufe0f", ""),
    (c) => c.codePointAt(0).toString(16),
  ).join("-");
  return (
    "data:image/svg+xml;base64," +
    fs
      .readFileSync("node_modules/@twemoji/svg/" + name + ".svg")
      .toString("base64")
  );
});
fs.writeFileSync("src/content/pictures.json", JSON.stringify(pictures));
