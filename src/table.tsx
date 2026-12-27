import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Menu,
  Lock,
  Check,
  Dices,
  BookOpen,
  Star,
  Flag,
  Undo2,
  Feather,
} from "lucide-react";
import {
  type Action,
  type Game,
  seat,
  paint,
  reason,
  cleared,
  faces,
  cards,
  dice,
} from "./engine";
import { TurnMotion } from "./TurnMotion";
import { picture } from "./art";
import { prefs, knock, sound } from "./sound";
import { motion, type Force, type Throw } from "./input";
const Roll = lazy(() => import("./roll"));
const supported = !!(
  window.WebAssembly && document.createElement("canvas").getContext("webgl2")
);
class Guard extends Component<{ children: ReactNode; fail: () => void }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
export function Picture({ id }: { id: number }) {
  const { src, col, row } = picture(id);
  return (
    <span
      data-piece={Math.floor(id / 6)}
      className={"tile " + dice[Math.floor(id / 6)].family}
    >
      <span
        role="img"
        aria-label={faces[id].label}
        className="painting"
        style={{
          backgroundImage: "url(" + src + ")",
          backgroundPosition: col * 20 + "% " + row * 20 + "%",
        }}
      />
    </span>
  );
}
export function CardTitle({ id }: { id: number }) {
  return (
    <strong>
      {cards[id].kind === "ending" ? <Flag /> : <Star />}
      {cards[id].kind}
    </strong>
  );
}
function grid(w: number, h: number, n: number, labels: boolean) {
  let best = 0,
    cols = 1;
  const extra = labels ? Math.max(38, Math.min(70, h * 0.11)) : 10;
  for (let k = 1; k <= n; k++) {
    // Five pictures form the same centered 3 + 2 spread across orientations.
    if (n === 5 && k !== 3 && w >= 270 && h >= 210) continue;
    const size = Math.min(
      ((w - (w < 350 ? 0 : 30)) / k) * 0.84,
      (h - (h > 310 ? 48 : 16)) / Math.ceil(n / k) - extra - 10,
      h * 0.46,
      w * 0.4,
      340,
    );
    if (size > best) {
      best = size;
      cols = k;
    }
  }
  const rows = Math.ceil(n / cols);
  const s = Math.max(w >= 300 && h >= 215 ? 64 : 48, Math.round(best));
  const dx = Math.min((w - (w < 350 ? 8 : 28)) / cols, s * 1.55),
    dy = Math.min(h / rows, s * 1.2 + extra);
  return Array.from({ length: n }, (_, i) => [
    ((i % cols) - (Math.min(cols, n - Math.floor(i / cols) * cols) - 1) / 2) *
      dx,
    (Math.floor(i / cols) - (rows - 1) / 2) * dy -
      (labels ? extra * (h < 260 ? 0.56 : 0.42) : 0),
    s,
    dx,
  ]);
}
export function Table({
  g,
  send,
  menu,
  card,
  paused,
  undo,
}: {
  g: Game;
  send: (a: Action) => void;
  menu: () => void;
  card: (id: number) => void;
  paused: boolean;
  undo: () => void;
}) {
  const tray = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState([300, 300]),
    [shaking, setShake] = useState(false);
  const [rolling, setRoll] = useState<Throw>(),
    control = useRef<Throw | undefined>(undefined);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  // Persist the physics result immediately. Only the presentation waits.
  const [hold, setHold] = useState<"pictures" | "word" | null>(null);
  const stage = hold ?? g.phase;
  const ended = g.phase === "finale";
  const roundRoll = g.phase === "roundRoll";
  const but = stage === "butsoRoll" || stage === "word",
    can = !hold && (but || roundRoll),
    tell = g.phase === "tell",
    player = seat(g);
  const [w, h] = bounds;
  const labels = prefs.labels;
  const positions = grid(w, h, g.tray.length, labels);
  const dock = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const reveal = useRef<{ x: number; y: number; size: number } | null>(null);
  useEffect(() => {
    if (!hold || paused || ended) return;
    const timer = window.setTimeout(
      () => {
        const rect = word.current?.getBoundingClientRect();
        if (rect)
          reveal.current = {
            x: rect.x + rect.width / 2,
            y: rect.y + rect.height / 2,
            size: rect.width,
          };
        setHold(null);
      },
      hold === "pictures" ? 2000 : 1000,
    );
    return () => clearTimeout(timer);
  }, [hold, paused, ended]);
  // Measure the real prompt after layout, including the landscape side rail.
  // An inverse transform keeps the result exactly over the final physics frame.
  useLayoutEffect(() => {
    const el = dock.current;
    const origin = reveal.current;
    reveal.current = null;
    if (!el || !origin || prefs.reduced || !el.animate) return;
    const rect = el.getBoundingClientRect();
    const dx = origin.x - rect.left - rect.width / 2;
    const dy = origin.y - rect.top - rect.height / 2;
    const scale = origin.size / el.offsetWidth;
    const start =
      "translate(" + dx + "px," + dy + "px) scale(" + scale + ") rotate(0deg)";
    el.animate(
      [
        { transform: start, offset: 0, easing: "cubic-bezier(.42,0,.2,1)" },
        {
          transform: "translate(0,-3px) scale(1.07) rotate(-7deg)",
          offset: 0.88,
        },
        { transform: "translate(0,0) scale(1) rotate(-4deg)" },
      ],
      { duration: 520, easing: "linear" },
    );
  }, [g.link, hold]);

  const ids = but ? [-1] : g.tray;
  const size = Math.min(w * 0.41, h * 0.46, 350);
  const targets = but ? [[0, h * 0.11, size]] : positions;
  const simple = prefs.reduced || !supported;
  useEffect(() => {
    if (!simple) void import("./roll").catch(() => {});
  }, [simple]);
  function start(force: Force = { x: 0, y: 0 }, held = false) {
    if (!can || paused) return;
    if (control.current) {
      if (control.current.held) control.current.force = force;
      return;
    }
    control.current = { force, held };
    setRoll(control.current);
    knock(0.45);
  }
  function release() {
    if (control.current) control.current.held = false;
    pointer.current = null;
  }
  function finish(v: number[]) {
    if (!control.current) return;
    if (!v.length)
      v =
        control.current.resolve?.() ??
        ids.map(() => Math.floor(Math.random() * 6));
    control.current = undefined;
    setRoll(undefined);
    if (but) {
      sound(v[0] % 2 ? "but" : "so");
      setHold("word");
    } else {
      knock(0.6);
      // The opening turn skips the Butso, so the pictures stay available.
      if (g.row.length) setHold("pictures");
    }
    send({ type: "settle", values: v });
  }
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => {
      if (!control.current)
        setBounds([e.contentRect.width, e.contentRect.height]);
    });
    observer.observe(tray.current!);
    return () => observer.disconnect();
  }, [rolling]);

  useEffect(() => {
    if (!rolling) return;
    let time = 0;
    const timer = setInterval(() => {
      if (
        !rolling.held &&
        !document.hidden &&
        (time += 50) >= (simple ? (prefs.reduced ? 150 : 650) : 4000)
      )
        finish([]);
    }, 50);
    return () => clearInterval(timer);
  }, [rolling]);
  useEffect(() => {
    if (paused || !can || !prefs.shake) return;
    return motion(
      (f) => start(f, true),
      release,
      () => setShake(true),
    );
  }, [stage, paused]);
  useEffect(() => {
    if (paused || hold) return;
    function key(e: KeyboardEvent) {
      if (e.code === "Space" && can && !e.repeat) {
        e.preventDefault();
        start();
      }
      if (e.key.startsWith("Arrow") && !can) {
        e.preventDefault();
        const all = Array.from(tray.current!.querySelectorAll("button"));
        const i = all.indexOf(document.activeElement as HTMLButtonElement);
        all[
          i < 0
            ? 0
            : (i + (/Left|Up/.test(e.key) ? -1 : 1) + all.length) % all.length
        ]?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const instruction =
    hold === "pictures"
      ? "Picture dice settled"
      : hold === "word"
        ? g.link
        : rolling
          ? "Rolling…"
          : can
            ? shaking
              ? but
                ? "Shake the Butso!"
                : "Shake to roll the dice!"
              : but
                ? "Roll the Butso"
                : "Flick or tap to roll"
            : tell
              ? (g.link || "Once there was") + "…"
              : (g.link ? g.link + "… " : "") + "Pick a die";
  const selected = g.tray.indexOf(g.pick);
  return (
    <TurnMotion game={g} stage={stage}>
      <header>
        <button
          className="round"
          aria-label="Menu"
          onClick={menu}
          disabled={!!rolling || ended || !!hold}
        >
          <Menu />
        </button>
        <div aria-live="polite">
          <h2
            className="player"
            key={g.round + "-" + player}
            style={{ color: paint[player] }}
          >
            <span>{g.players[player]}’s turn</span>{" "}
            <small>· Round {g.round}</small>
          </h2>
          <span className="sr">{instruction}</span>
          <span className="sr">
            {!can && g.results.map((i) => faces[i].label).join(", ")}
          </span>
        </div>
        <button
          className="round"
          aria-label="Undo"
          disabled={!!rolling || ended || !!hold}
          onClick={undo}
        >
          <Undo2 />
        </button>
      </header>
      <aside>
        {g.cards.map((id, i) => (
          <button
            key={id}
            className={
              "card " +
              (i === 2 ? "ending " : "") +
              (cleared(g).includes(id)
                ? "cleared"
                : !reason(g, id)
                  ? "glow"
                  : "")
            }
            onClick={() => card(id)}
            disabled={!!rolling || ended || !!hold}
          >
            <CardTitle id={id} />
            <span>{cards[id].text}</span>
            {cleared(g).includes(id) ? (
              <b>
                <Check />
              </b>
            ) : i === 2 && cleared(g).length < 2 ? (
              <Lock className="lock" />
            ) : null}
          </button>
        ))}
      </aside>
      <div
        ref={tray}
        data-hold={hold ?? undefined}
        className={"tray " + (can ? "ready " : "") + (tell ? "tell" : "")}
        onPointerDown={(e) => {
          if (can && !rolling) {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = { x: e.clientX, y: e.clientY };
          }
        }}
        onPointerMove={(e) => {
          if (pointer.current) {
            const { x, y } = pointer.current;
            const dx = e.clientX - x,
              dy = y - e.clientY;
            if (Math.hypot(dx, dy) > 3) {
              start(
                {
                  x: Math.max(-25, Math.min(25, dx)),
                  y: Math.max(-25, Math.min(25, dy)),
                },
                true,
              );
              pointer.current = { x: e.clientX, y: e.clientY };
            }
          }
        }}
        onPointerUp={() => {
          if (pointer.current) {
            if (!control.current) start();
            release();
          }
        }}
        onLostPointerCapture={() => {
          if (pointer.current) release();
        }}
      >
        {roundRoll && !rolling && (
          <button className="gold roll-start" onClick={() => start()}>
            Roll
          </button>
        )}
        {rolling && !simple && (
          <div className="canvas" style={{ width: w, height: h }}>
            <Guard fail={() => finish([])}>
              <Suspense>
                <Roll {...{ w, h, ids, targets, finish, control: rolling }} />
              </Suspense>
            </Guard>
          </div>
        )}
        {but && (
          <div className="reserve">
            {g.results.map((i) => (
              <Picture key={i} id={i} />
            ))}
          </div>
        )}
        {hold === "word" ? (
          <div
            ref={word}
            className={"special revealed " + g.link}
            style={{ width: size, fontSize: size * 0.35 }}
          >
            {g.link}
          </div>
        ) : (
          but && (
            <div
              className={
                "special " +
                (rolling ? (simple ? "toss" : "launching") : "arriving")
              }
              style={{ width: size, fontSize: size * 0.33 }}
            >
              SO<small>BUT</small>
            </div>
          )
        )}
        {!but &&
          (!roundRoll || rolling) &&
          g.tray.map((d, i) => {
            const [x, y, s, dx] = positions[i],
              id = g.results[i] ?? d * 6 + 4,
              chosen = g.pick === d;
            const mini = Math.min(
              ((w - 18) / (g.tray.length - 1)) * 0.87,
              h * 0.22,
            );
            const width = tell
              ? chosen
                ? Math.min(h * 0.5, w * 0.61)
                : mini
              : s;
            const left = tell
              ? chosen
                ? 0
                : (i - (i > selected ? 1 : 0) - (g.tray.length - 2) / 2) *
                  mini *
                  1.13
              : x;
            const top = tell ? (chosen ? -h * 0.135 : h * 0.34) : y;
            // Carry the final physics coordinates into the next reserve animation.
            if (roundRoll && (!simple || prefs.reduced))
              return (
                <span
                  key={d}
                  aria-hidden="true"
                  data-piece={d}
                  className="landing"
                  style={{
                    left: w / 2 + x,
                    top: h / 2 + y,
                    width: s,
                    height: s,
                  }}
                />
              );
            return (
              <button
                key={d}
                disabled={!!hold}
                tabIndex={can ? -1 : 0}
                className={
                  "die " +
                  (chosen ? "chosen " : "") +
                  (rolling ? (simple ? "toss" : "launching") : "")
                }
                aria-label={
                  can
                    ? "Roll dice"
                    : hold
                      ? faces[id].label
                      : faces[id].label + ", pick this die"
                }
                style={{
                  left: w / 2 + left,
                  top: h / 2 + top,
                  width,
                  height: width,
                }}
                onClick={(e) => {
                  if (!can) {
                    knock();
                    send({ type: "pick", id: d });
                  } else if (!e.detail) start();
                }}
              >
                <Picture id={id} />
                {!can && labels && (!tell || chosen) && (
                  <span
                    className="label"
                    style={{ width: tell ? w * 0.9 : dx - 2 }}
                  >
                    {faces[id].label}
                  </span>
                )}
              </button>
            );
          })}
      </div>
      <footer>
        <BookOpen />
        {!g.row.length
          ? "Your story starts here"
          : g.row.map((e) => (
              <span className="beat" key={e.die}>
                {e.link && <span className="story-word">{e.link}</span>}
                <Picture id={e.face} />
                {e.clears.length > 0 && <Star />}
              </span>
            ))}
      </footer>
      <section className="action">
        {!hold && g.link && (
          <div
            ref={dock}
            role="img"
            aria-label={"Butso rolled " + g.link}
            className={"special docked " + g.link}
          >
            {g.link}
          </div>
        )}
        {tell && (
          <span className={g.link ? "hint" : "opening"}>
            {!g.link
              ? "Once there was…"
              : g.pending.length
                ? "Card cleared!"
                : g.cards.some((id) => !reason(g, id))
                  ? "Tell your part. Tap a card if it happened."
                  : "Tell your part of the story."}
          </span>
        )}
        {hold ? null : ended ? (
          <span>The end!</span>
        ) : roundRoll ? null : but ? (
          <button
            className="gold"
            disabled={!!rolling || ended || !!hold}
            onClick={() => start()}
          >
            <Dices />
            Roll
          </button>
        ) : tell ? (
          <button className="gold" onClick={() => send({ type: "done" })}>
            <Check />
            Done
          </button>
        ) : (
          <span>
            {!g.link && <Feather />}
            {g.link === "BUT"
              ? "What gets in the way?"
              : g.link
                ? "What happens because of that?"
                : "Once there was…"}
          </span>
        )}
      </section>
    </TurnMotion>
  );
}
