import { DotInvite } from "./DotInvite";
import { Logo } from "./Logo";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  Settings,
  Play,
  BookOpen,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Home,
  Undo2,
  X,
  PenLine,
  Users,
} from "lucide-react";
import confetti from "canvas-confetti";
import { colors, paint, type Turn } from "./engine";
import { prefs, sound, knock } from "./sound";
import { ask } from "./input";
import { Table, Picture } from "./table";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-800.css";
import "./style.css";
function Toy({ names, i }: { names: string[]; i: number }) {
  const [index, change] = useState(0);
  const pos = useRef<{ x: number; y: number } | null>(null);
  return (
    <button
      className={"toy toy" + i}
      aria-label={"Toss the " + names[index] + " die"}
      onPointerDown={(e) => {
        pos.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (pos.current)
          e.currentTarget.style.translate =
            e.clientX -
            pos.current.x +
            "px " +
            (e.clientY - pos.current.y) +
            "px";
      }}
      onLostPointerCapture={(e) => {
        pos.current = null;
        e.currentTarget.style.translate = "";
      }}
      onClick={() => {
        change((index + 1) % names.length);
        knock();
      }}
    >
      <img
        key={index}
        draggable={false}
        alt=""
        src={"./toy" + (i * 6 + index) + ".webp"}
      />
    </button>
  );
}
function Dialog({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="panel">
        <button className="close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}

function App() {
  const [page, go] = useState("home"),
    [modal, show] = useState(""),
    [dot, includeDot] = useState(false),
    [count, setCount] = useState(3),
    [names, setNames] = useState<string[]>([]),
    [expanded, expand] = useState(false),
    [players, setPlayers] = useState<string[]>([]),
    [settings, update] = useState({ ...prefs }),
    [row, setRow] = useState<Turn[]>([]),
    [turn, setTurn] = useState<Turn>(),
    [step, seek] = useState(0);
  const table = page === "game";
  function close() {
    show("");
  }
  function home() {
    setRow([]);
    includeDot(false);
    setTurn(undefined);
    go("home");
    close();
  }
  function launch(group: string[]) {
    setPlayers(group);
    setRow([]);
    setTurn(undefined);
    go("game");
  }
  function adjust(p: Partial<typeof prefs>) {
    Object.assign(prefs, p);
    update({ ...prefs });
    try {
      localStorage.prefs = JSON.stringify(prefs);
    } catch {}
  }
  const timer = (
    <label>
      Turn timer
      <select
        value={settings.seconds}
        onChange={(e) => adjust({ seconds: +e.target.value })}
      >
        {[15, 30, 45, 60, 90, 120, 0].map((s) => (
          <option key={s} value={s}>
            {s ? s + " seconds" : "Untimed"}
          </option>
        ))}
      </select>
    </label>
  );
  function end() {
    const story = turn?.selected.length ? [...row, turn] : row;
    if (!story.length) return home();
    setRow(story);
    setTurn(undefined);
    seek(0);
    go("end");
    close();
    sound("end");
    if (!prefs.reduced)
      confetti({
        particleCount: 90,
        spread: 90,
        origin: { y: 0.72 },
        colors: ["#ffcd62", "#7de5d4", "#ff957a"],
      });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal || e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (table) show("menu");
        else if (page === "players") home();
        else if (page === "retell") go("end");
      }
      if (page === "retell") {
        if (e.key === "ArrowRight") seek(Math.min(step + 1, row.length - 1));
        if (e.key === "ArrowLeft") seek(Math.max(step - 1, 0));
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (!table || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined,
      done = false;
    async function acquire() {
      if (!document.hidden)
        try {
          lock = await navigator.wakeLock.request("screen");
          if (done) lock.release();
        } catch {}
    }
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      done = true;
      lock?.release();
      document.removeEventListener("visibilitychange", acquire);
    };
  }, [table]);
  const mute = (
    <button
      className="round"
      aria-label={settings.volume ? "Mute sound" : "Enable sound"}
      onClick={() => adjust({ volume: settings.volume ? 0 : 0.7 })}
    >
      {settings.volume ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const nav = (
    <button className="round back" aria-label="Home" onClick={home}>
      <ChevronLeft />
    </button>
  );
  return (
    <div
      className={"app " + page + (prefs.reduced ? " reduced" : "")}
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) sound("snap", 0.22);
      }}
    >
      {page === "home" && (
        <>
          <div className="flies">
            {Array.from({ length: 22 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 99) + "%",
                  top: ((i * 13) % 63) + "%",
                  animationDelay: -i * 0.74 + "s",
                }}
              />
            ))}
          </div>
          <nav>
            {mute}
            <button
              className="round"
              aria-label="Settings"
              onClick={() => show("settings")}
            >
              <Settings />
            </button>
          </nav>
          <main className="cover">
            <Logo />
            <div className="tag">Roll a story together</div>
            <div className="toys">
              <Toy
                i={0}
                names={["fox", "moon", "mushroom", "lion", "rocket", "rainbow"]}
              />
              <Toy
                i={1}
                names={[
                  "castle",
                  "crown",
                  "dragon",
                  "crystal ball",
                  "unicorn",
                  "wizard",
                ]}
              />
              <Toy
                i={2}
                names={[
                  "rocket",
                  "star",
                  "ringed planet",
                  "alien",
                  "Earth",
                  "robot",
                ]}
              />
            </div>
            <div className="buttons">
              <button className="gold play" onClick={() => go("players")}>
                <Play fill="currentColor" />
                Play{" "}
              </button>
              <div className="links">
                <button onClick={() => show("help")}>
                  <CircleHelp />
                  How to play
                </button>
              </div>
            </div>
          </main>
        </>
      )}
      {page === "players" && (
        <>
          {nav}
          <main className="panel setup">
            <Users />
            <h2>How many players?</h2>
            <div className="numbers">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  aria-pressed={n === count}
                  onClick={() => setCount(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p>Youngest goes first. Then go around the table.</p>
            <button onClick={() => expand(!expanded)} aria-expanded={expanded}>
              <PenLine />
              {expanded ? "Hide names" : "Add names"} (optional)
            </button>
            {expanded && (
              <div className="names">
                {colors.slice(0, dot ? count - 1 : count).map((c, i) => (
                  <label key={c}>
                    <i style={{ background: paint[i] }} />
                    <input
                      maxLength={18}
                      aria-label={c}
                      placeholder={c}
                      value={names[i] || ""}
                      onChange={(e) => {
                        const a = names.slice();
                        a[i] = e.target.value;
                        setNames(a);
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
            <label>
              Include Dot as the last player
              <input
                type="checkbox"
                checked={dot}
                onChange={(e) => includeDot(e.target.checked)}
              />
            </label>
            {timer}
            {dot && <button onClick={() => show("invite")}>Invite Dot</button>}
            {settings.shake && "DeviceMotionEvent" in window && (
              <small>Shake your phone to roll the dice.</small>
            )}
            <button
              className="gold"
              onClick={() => {
                ask();
                launch(
                  colors
                    .slice(0, count)
                    .map((c, i) =>
                      dot && i === count - 1 ? "Dot" : names[i]?.trim() || c,
                    ),
                );
              }}
            >
              Start the story <ChevronRight />
            </button>
          </main>
        </>
      )}

      {table && (
        <Table
          {...{ row, turn, players, setTurn, dot }}
          done={(t) => setRow([...row, t])}
          paused={!!modal}
          menu={() => show("menu")}
        />
      )}
      {page === "end" && (
        <main className="panel">
          <BookOpen />
          <h2>The end</h2>
          <p>
            {row.length} {row.length === 1 ? "turn" : "turns"} together. Take
            one last look before you leave. Stories aren’t saved.
          </p>
          <button
            className="gold"
            onClick={() => {
              seek(0);
              go("retell");
            }}
          >
            Retell the story
          </button>
          <button onClick={() => launch(players)}>
            <RefreshCw />
            Play again
          </button>
          <button onClick={home}>
            <Home />
            Home
          </button>
        </main>
      )}
      {page === "retell" && (
        <main className="reader">
          <button onClick={() => go("end")}>
            <X />
            Close
          </button>
          <p style={{ color: paint[step % players.length] }}>
            {players[step % players.length]} · {step + 1} / {row.length}
          </p>
          <h2>{row[step].link || "Once there was"}…</h2>
          <div className="spread-pics" key={step}>
            {row[step].selected.map((id) => (
              <Picture key={id} id={id} />
            ))}
          </div>
          <div>
            <button
              disabled={!step}
              aria-label="Previous"
              onClick={() => seek(step - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="gold"
              onClick={() =>
                step + 1 === row.length ? go("end") : seek(step + 1)
              }
            >
              {step + 1 === row.length ? "Finish" : "Next"}
              <ChevronRight />
            </button>
          </div>
        </main>
      )}
      {modal && (
        <Dialog close={close}>
          {modal === "invite" && (
            <DotInvite count={count} seconds={settings.seconds} close={close} />
          )}
          {modal === "help" && (
            <>
              <h2>How to play</h2>
              <div className="rules">
                <p>
                  <Picture id={90} />
                  Tap Roll, flick the tray or shake. Start with “Once there
                  was…” and use one or more pictures.
                </p>
                <p>
                  <Picture id={148} />
                  On later turns, AND adds to the story. BUT throws in a twist.
                </p>
                <p>
                  <Picture id={150} />
                  Tap pictures to select or deselect them. Ideas pauses the
                  timer and suggests ways to use them.
                </p>
                <p>
                  <Picture id={276} />
                  Finish your sentence even if time runs out. Tap Done to pass.
                  Choose End story in the menu whenever you’re ready.
                </p>
              </div>
              <button className="gold" onClick={close}>
                Got it
              </button>
            </>
          )}
          {modal === "menu" && (
            <>
              <h2>Story break</h2>
              <button className="gold" onClick={close}>
                Resume
              </button>
              {row.length > 0 && !turn && (
                <button
                  onClick={() => {
                    setTurn(row[row.length - 1]);
                    setRow(row.slice(0, -1));
                    close();
                  }}
                >
                  <Undo2 />
                  Undo last turn
                </button>
              )}
              <button onClick={() => show("help")}>
                <CircleHelp />
                How to play
              </button>
              <button onClick={() => show("settings")}>
                <Settings />
                Settings
              </button>
              {mute}
              <button onClick={() => show("end")}>
                <BookOpen />
                End story
              </button>
            </>
          )}
          {modal === "end" && (
            <>
              <h2>End story?</h2>
              <p>
                {row.length || turn?.selected.length
                  ? "You can retell it once you finish. "
                  : ""}
                Stories aren’t saved.
              </p>
              <button className="gold" onClick={end}>
                End story
              </button>
              <button onClick={close}>Keep playing</button>
            </>
          )}
          {modal === "settings" && (
            <>
              <h2>Settings</h2>
              {timer}{" "}
              <label>
                Sound
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".05"
                  value={settings.volume}
                  onChange={(e) => adjust({ volume: +e.target.value })}
                />
              </label>
              {(["labels", "reduced", "shake", "vibrate"] as const).map(
                (k, i) =>
                  k === "vibrate" && !navigator.vibrate ? null : (
                    <label key={k}>
                      {
                        [
                          "Picture labels",
                          "Reduced motion",
                          "Shake to roll",
                          "Vibration",
                        ][i]
                      }
                      <input
                        type="checkbox"
                        checked={settings[k]}
                        onChange={() => adjust({ [k]: !settings[k] })}
                      />
                    </label>
                  ),
              )}
              {settings.shake && (
                <label>
                  Sensitivity
                  <select
                    value={settings.sensitivity}
                    onChange={(e) => adjust({ sensitivity: +e.target.value })}
                  >
                    <option value="8">Gentle</option>
                    <option value="12">Normal</option>
                    <option value="18">Wild</option>
                  </select>
                </label>
              )}
              <button className="gold" onClick={close}>
                Done
              </button>
              <small>
                360 storybook illustrations
                <br />
                Sounds by Wuzzy and Kenney · CC0
              </small>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
