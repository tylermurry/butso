import { prefs } from "./sound";
export type Force = { x: number; y: number };
export type Throw = { held: boolean; force: Force; resolve?: () => number[] };
type Motion = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<string>;
};
export async function ask() {
  if (!prefs.shake || !window.DeviceMotionEvent || localStorage.denied) return;
  try {
    if (
      (window.DeviceMotionEvent as Motion).requestPermission &&
      (await (window.DeviceMotionEvent as Motion).requestPermission!()) !==
        "granted"
    )
      localStorage.denied = "1";
  } catch {}
}
export function motion(
  start: (f: Force) => void,
  end: () => void,
  ready: () => void,
) {
  const since = performance.now();
  let gravity: number[] | undefined,
    previous: number[] | undefined,
    changes: number[] = [],
    active = false,
    timer = 0,
    seen = false;
  function release() {
    if (active) end();
    active = false;
    changes = [];
    previous = undefined;
  }
  function move(e: DeviceMotionEvent) {
    const a =
      e.acceleration?.x != null
        ? e.acceleration
        : e.accelerationIncludingGravity;
    if (a?.x == null) return;
    if (!seen) {
      ready();
      seen = true;
    }
    const values = [a.x, a.y || 0, a.z || 0];
    gravity ??= values.slice();
    const v = values.map((x, i) => {
      gravity![i] += 0.12 * (x - gravity![i]);
      return a === e.acceleration ? x : x - gravity![i];
    });
    const now = performance.now(),
      size = Math.hypot(...v);
    if (now - since < 600) return;
    if (size > prefs.sensitivity) {
      if (previous && v.reduce((s, x, i) => s + x * previous![i], 0) < 0)
        changes.push(now);
      previous = v;
      changes = changes.filter((t) => now - t < 500);
      if (changes.length >= 2) active = true;
    }
    if (active && size >= 4) {
      const angle = ((screen.orientation?.angle || 0) * Math.PI) / 180,
        c = Math.cos(angle),
        s = Math.sin(angle);
      start({ x: v[0] * c - v[1] * s, y: v[1] * c + v[0] * s });
      clearTimeout(timer);
      timer = window.setTimeout(release, 350);
    }
  }
  window.addEventListener("devicemotion", move);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("devicemotion", move);
  };
}
