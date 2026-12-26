import { Quaternion, Vector3 } from "three";
export const axes = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];
export function top(q: Quaternion) {
  const heights = axes.map((a) => a.clone().applyQuaternion(q).z);
  const high = Math.max(...heights);
  return { index: heights.indexOf(high), level: high > Math.cos(Math.PI / 18) };
}
export function orientation(rand = Math.random) {
  const u = rand(),
    a = rand() * 2 * Math.PI,
    b = rand() * 2 * Math.PI;
  return new Quaternion(
    Math.sqrt(1 - u) * Math.sin(a),
    Math.sqrt(1 - u) * Math.cos(a),
    Math.sqrt(u) * Math.sin(b),
    Math.sqrt(u) * Math.cos(b),
  );
}
