import sharp from "sharp";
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

assert(dice.every((d) => d.faces.length === 6));
assert(cards.every((c, i) => c.text.length <= 90 && c.id === i));
assert.equal(faces.length, 360);
const illustrations = new Set();
for (let i = 0; i < faces.length; i += 36) {
  const {
    data,
    info: { width, height },
  } = await sharp("public/faces" + i / 36 + ".webp")
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert(
    width === height && width % 6 === 0,
    "Expected a 6 × 6 illustration sheet",
  );
  const side = width / 6;
  for (let j = 0; j < 36; j++) {
    const { id, label } = faces[i + j];
    assert(id === i + j && label.length <= 24);
    const pixels = [];
    for (let y = 0; y < side; y++) {
      const offset = (Math.floor(j / 6) * side + y) * width + (j % 6) * side;
      pixels.push(data.subarray(offset, offset + side));
    }
    const cell = Buffer.concat(pixels);
    assert(
      cell.filter((v) => v < 200).length > side * side * 0.03,
      "Blank illustration for " + label,
    );
    const key = cell.toString("base64");
    assert(!illustrations.has(key), "Repeated illustration for " + label);
    illustrations.add(key);
  }
}
