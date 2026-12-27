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

import { Menu, Check, BookOpen, Lightbulb, X, RefreshCw } from "lucide-react";
import { draw, settle, faces, dice, paint, type Turn } from "./engine";
import { ideaDeck } from "./ideas";
import { Timer } from "./Timer";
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

function grid(w: number, h: number, labels: boolean, word: boolean) {
  const extra = labels ? Math.min(65, Math.max(30, h * 0.105)) : 6;
  const s = Math.max(
    40,
    Math.floor(Math.min((w - 42) / 3.55, (h - 42) / 2 - extra, 340)),
  );
  const dx = Math.min((w - 32) / 3, s * 1.55);
  const dy = Math.min((h - 32) / 2, s * 1.2 + extra);
  return [-1, 0, 1, word ? -1 : -0.5, word ? 1 : 0.5, 0].map((offset, i) => [
    offset * dx,
    (i < 3 ? -0.5 : 0.5) * dy - extra * 0.42,
    i === 5 ? s * 0.83 : s,
    dx,
  ]);
}
function Ideas({ turn, close }: { turn: Turn; close: () => void }) {
  const [deck] = useState(() => ideaDeck(turn));
  const [index, next] = useState(0);
  const idea = deck[index % deck.length];
  return (
    <>
      <div className="hint" role="status" key={index}>
        <strong>
          {idea.ids.map((id) => faces[id].label).join(" + ")}
          {prefs.seconds ? " · Timer paused" : ""}
        </strong>
        {idea.text}
      </div>
      <div className="tools">
        <button className="outline" onClick={() => next(index + 1)}>
          <RefreshCw />
          Another
        </button>
        <button aria-label="Close ideas" autoFocus onClick={close}>
          <X />
        </button>
      </div>
    </>
  );
}
export function Table({
  row,
  turn,
  setTurn,
  done,
  players,
  dot,
  menu,
  paused,
}: {
  row: Turn[];
  turn?: Turn;
  setTurn: (v?: Turn) => void;
  done: (t: Turn) => void;
  players: string[];
  dot: boolean;
  menu: () => void;
  paused: boolean;
}) {
  const tray = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState([300, 300]),
    [shaking, setShake] = useState(false);
  const [rolling, setRoll] = useState<Throw>(),
    control = useRef<Throw | undefined>(undefined);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  const [ideas, show] = useState(false);
  const [stage, phase] = useState<"hold" | "fly" | "ready" | "archive">(
    "ready",
  );
  const [batch, setBatch] = useState(() => draw());
  const [w, h] = bounds,
    player = row.length % players.length,
    dotTurn = dot && player === players.length - 1,
    labels = prefs.labels || dotTurn;
  const speak =
    dotTurn &&
    stage === "ready" &&
    turn?.selected.length === 0 &&
    !paused &&
    !ideas;
  const cueNumber = Math.floor(row.length / players.length) + 1;
  const ids = row.length ? [...batch, -1] : batch;
  const can = !turn && stage === "ready",
    hold = stage !== "ready";
  const targets = grid(w, h, labels, !!row.length);
  const positions = grid(w, h, labels, stage === "hold");
  const dock = useRef<HTMLDivElement>(null),
    word = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const footer = useRef<HTMLElement>(null);
  const origins = useRef<DOMRect[]>([]);
  useEffect(() => {
    if (paused || stage === "ready") return;
    const id = setTimeout(
      () => {
        if (stage === "hold") {
          origin.current = word.current?.getBoundingClientRect() ?? null;
          phase("fly");
        } else phase("ready");
      },
      prefs.reduced ? 0 : stage === "hold" ? 1400 : stage === "fly" ? 520 : 540,
    );
    return () => clearTimeout(id);
  }, [stage, paused]);
  useLayoutEffect(() => {
    const el = dock.current,
      from = origin.current;
    origin.current = null;
    if (!el || !from || prefs.reduced) return;
    const to = el.getBoundingClientRect();
    const dx = from.left - to.left + (from.width - to.width) / 2,
      dy = from.top - to.top + (from.height - to.height) / 2;
    el.animate(
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            from.width / el.offsetWidth +
            ")",
        },
        { transform: "rotate(-4deg)" },
      ],
      { duration: 520, easing: "cubic-bezier(.42,0,.18,1)" },
    );
  }, [stage]);
  function archive() {
    if (!turn || !turn.selected.length || hold) return;
    origins.current = turn.selected.map((id) =>
      tray
        .current!.querySelector('[data-face="' + id + '"] .tile')!
        .getBoundingClientRect(),
    );
    setBatch(draw(turn.pictures.map((id) => Math.floor(id / 6))));
    sound("stamp", 0.55);
    done(turn);
    setTurn();
    phase("archive");
  }
  useLayoutEffect(() => {
    const bar = footer.current!;
    bar.scrollLeft = bar.scrollWidth;
    const from = origins.current;
    origins.current = [];
    if (!from.length || prefs.reduced) return;
    bar.lastElementChild
      ?.querySelectorAll<HTMLElement>(".tile")
      .forEach((el, i) => {
        const a = from[i],
          b = el.getBoundingClientRect();
        const copy = el.cloneNode(true) as HTMLElement;
        copy.setAttribute("aria-hidden", "true");
        Object.assign(copy.style, {
          position: "fixed",
          top: b.y + "px",
          left: b.x + "px",
          width: b.width + "px",
          zIndex: 9,
          pointerEvents: "none",
        });
        document.body.append(copy);
        el.style.visibility = "hidden";
        const anim = copy.animate(
          [
            {
              transform:
                "translate(" +
                (a.x - b.x + (a.width - b.width) / 2) +
                "px," +
                (a.y - b.y + (a.height - b.height) / 2) +
                "px) scale(" +
                a.width / b.width +
                ")",
            },
            { transform: "none" },
          ],
          {
            duration: 440,
            delay: i * 23,
            fill: "both",
            easing: "cubic-bezier(.4,0,.17,1)",
          },
        );
        anim.onfinish = () => {
          copy.remove();
          el.style.visibility = "";
        };
      });
  }, [row]);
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

    const result = settle(ids, v);
    if (result.link) {
      sound(result.link.toLowerCase());
      if (!prefs.reduced) phase("hold");
    } else knock(0.6);
    setTurn(result);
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
  }, [can, paused]);
  useEffect(() => {
    if (paused || hold) return;
    function key(e: KeyboardEvent) {
      if (ideas && e.key === "Escape") {
        e.preventDefault();
        show(false);
        return;
      }
      if (ideas) return;
      if (
        e.code === "Space" &&
        can &&
        !e.repeat &&
        !(e.target as Element).closest("button:not(.roll-start)")
      ) {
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
  return (
    <main className="table">
      <header>
        <button
          className="round"
          aria-label="Menu"
          onClick={menu}
          disabled={!!rolling || hold}
        >
          <Menu />
        </button>
        <h2
          className={speak ? "player dot-cue" : "player"}
          aria-live="polite"
          key={row.length}
          style={{ color: paint[player] }}
        >
          {speak ? "DOT SPEAK #" + cueNumber : players[player] + "’s turn"}
        </h2>
        <Timer
          key={row.length + "-" + prefs.seconds}
          seconds={prefs.seconds}
          active={!!turn && !hold}
          paused={paused || ideas}
        />
      </header>
      <div
        ref={tray}
        data-hold={hold ?? undefined}
        className={can ? "tray ready" : "tray"}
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
        {can && !rolling && (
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

        {rolling && simple && <div className="rolling">Rolling…</div>}
        {stage === "hold" && turn && (
          <div
            ref={word}
            className={"special revealed " + turn.link}
            style={{
              position: "absolute",
              left: "50%",
              top: h / 2 + targets[5][1],
              width: targets[5][2],
              fontSize: targets[5][2] * 0.33,
              transform: "none",
            }}
          >
            {turn.link}
          </div>
        )}
        {turn?.pictures.map((id, i) => {
          const [x, y, s, dx] = positions[i],
            chosen = turn.selected.includes(id);
          return (
            <button
              key={id}
              data-face={id}
              className={"die " + (chosen ? "chosen" : "")}
              aria-label={faces[id].label}
              aria-pressed={chosen}
              disabled={hold}
              style={{ width: s, height: s, left: w / 2 + x, top: h / 2 + y }}
              onClick={() => {
                knock(0.35);
                setTurn({
                  ...turn,
                  selected: chosen
                    ? turn.selected.filter((n) => n !== id)
                    : [...turn.selected, id],
                });
              }}
            >
              <Picture id={id} />
              {chosen && (
                <b>
                  <Check />
                </b>
              )}
              {labels && (
                <span className="label" style={{ width: dx - 3 }}>
                  {faces[id].label}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <section className="prompt">
        {turn && stage !== "hold" ? (
          <>
            {turn.link && (
              <div ref={dock} className={"special docked " + turn.link}>
                {turn.link}
              </div>
            )}
            {ideas ? (
              <Ideas
                key={turn.selected.join()}
                turn={turn}
                close={() => show(false)}
              />
            ) : (
              <>
                <div className="hint" aria-live="polite">
                  <strong>
                    {turn.link === "AND"
                      ? "And then…"
                      : turn.link
                        ? "But then…"
                        : "Once there was…"}
                  </strong>
                  {dotTurn
                    ? "Tap the pictures Dot uses, then Done."
                    : turn.instruction}
                </div>
                <div className="tools">
                  <button
                    className="outline"
                    disabled={hold}
                    onClick={() => show(true)}
                  >
                    <Lightbulb />
                    Ideas
                  </button>
                  <button
                    className="gold"
                    disabled={hold || !turn.selected.length}
                    onClick={archive}
                  >
                    Done
                    <Check />
                  </button>
                </div>
              </>
            )}
          </>
        ) : null}
      </section>
      <footer ref={footer} aria-label="Storyline">
        <BookOpen />
        {row.map((beat, i) => (
          <div className="beat" key={i}>
            {beat.link}
            {beat.selected.map((id) => (
              <Picture key={id} id={id} />
            ))}
          </div>
        ))}
      </footer>
    </main>
  );
}
