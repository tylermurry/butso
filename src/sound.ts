export const prefs = {
  seconds: 30,
  volume: 0.7,
  vibrate: true,
  labels: true,
  shake: true,
  sensitivity: 12,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  ...JSON.parse(localStorage.getItem("prefs") || "{}"),
} as {
  seconds: number,
  volume: number;
  vibrate: boolean;
  labels: boolean;
  shake: boolean;
  sensitivity: number;
  reduced: boolean;
};
let ctx: AudioContext,
  last = 0;
const buffers: Record<string, AudioBuffer> = {};
function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    for (const key of [
      "and",
      "but",
      "end",
      "stamp",
      "snap",
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
    ])
      fetch("./" + key + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => (buffers[key] = b))
        .catch(() => {});
  }
  if (ctx.state !== "running") void ctx.resume();
}
window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", unlock);
export function sound(key: string, amount = 1) {
  if (key === "stamp" && prefs.vibrate) navigator.vibrate?.(40);
  if (!buffers[key] || !prefs.volume) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = buffers[key];
  gain.gain.value = amount * prefs.volume;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
export function knock(force = 1) {
  if (performance.now() - last < 55) return;
  last = performance.now();
  if (prefs.vibrate) navigator.vibrate?.(6);
  sound(String(1 + Math.floor(Math.random() * 8)), Math.min(1, force));
}
