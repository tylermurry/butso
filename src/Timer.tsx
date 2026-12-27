import { useEffect, useRef, useState } from "react";
import { Timer as Clock, Pause, Infinity as Unlimited } from "lucide-react";
import { sound } from "./sound";
export function Timer({
  seconds,
  paused,
  active,
}: {
  seconds: number;
  paused: boolean;
  active: boolean;
}) {
  const remaining = useRef(seconds * 1000);
  const [ms, set] = useState(remaining.current);
  useEffect(() => {
    if (!active || paused || !remaining.current) return;
    let last = performance.now(),
      hidden = document.hidden;
    function tick() {
      const now = performance.now();
      if (!hidden && remaining.current > 0) {
        const before = Math.ceil(remaining.current / 1000);
        remaining.current = Math.max(0, remaining.current - (now - last));
        const after = Math.ceil(remaining.current / 1000);
        if (!after) sound("end", 0.65);
        else if (after < before && after <= 5) sound("1", 0.22);
        set(remaining.current);
      }
      last = now;
      hidden = document.hidden;
    }
    const interval = setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active, paused]);
  const s = Math.ceil(ms / 1000);
  return (
    <div
      role="timer"
      className={"clock " + (seconds && s <= 10 ? "warm" : "")}
      aria-label={
        !seconds ? "Untimed" : s + " seconds" + (paused ? " paused" : "")
      }
    >
      {!seconds ? (
        <Unlimited />
      ) : (
        <>
          {paused && active ? <Pause /> : <Clock />}
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
          <i style={{ transform: "scaleX(" + ms / (seconds * 1000) + ")" }} />
        </>
      )}
    </div>
  );
}
