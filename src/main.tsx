import { useState, useRef, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  Volume2,
  VolumeX,
  Settings,
  Play,
  BookOpen,
  BookOpenText,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Check,
  Home,
  Undo2,
  X,
  Trash2,
  PenLine,
  Users,
  Plus,
  Star,
  Feather,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  start,
  reduce,
  colors,
  paint,
  faces,
  cards,
  reason,
  type Action,
  type Game,
  type Story,
} from "./engine";
import { prefs, sound, knock } from "./sound";
import { ask } from "./input";
import { Table, Picture, CardTitle } from "./table";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-800.css";
import "./style.css";

type Data = {
  g?: Game;
  history: Game[];
  stories: Story[];
  recent: number[][];
  avoid: number[];
  count: number;
};
const empty: Data = {
  history: [],
  stories: [],
  recent: [],
  avoid: [],
  count: 3,
};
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
function Help() {
  return (
    <>
      <h2>How to play</h2>
      <div className="rules">
        {[
          ["gamble", "Roll the picture dice together, youngest player first."],
          ["goat", "Pick a picture and start with “Once there was…”"],
          [
            "crash",
            "On later turns roll the Butso first, then pick and say SO for a result or BUT for a problem.",
          ],
          ["trophy", "Tell a sentence or two, tapping a card if it happened."],
        ].map(([pic, t]) => (
          <p key={pic}>
            <Picture id={faces.find((f) => f.label === pic)!.id} />
            {t}
          </p>
        ))}
        <p>
          Clear both Moments in any order, then the Ending. One card per round
          until round 6, when you can clear as many as you like.
        </p>
        <h3>Table rules</h3>Build on ideas without canceling them. Pictures can
        mean anything. Hear “and then”? Everyone yells “AND THEN?!” and the
        teller fixes it with SO or BUT.
      </div>
    </>
  );
}
function App({ initial }: { initial: Data }) {
  const [data, save] = useState(initial),
    [page, go] = useState("home"),
    [modal, show] = useState(""),
    [names, setNames] = useState<string[]>([]),
    [expanded, expand] = useState(false),
    [title, name] = useState(""),
    [story, read] = useState<Story>(),
    [step, seek] = useState(0),
    [card, select] = useState(-1),
    [settings, update] = useState({ ...prefs }),
    [error, warn] = useState(false);
  const swipe = useRef(0);
  const g = data.g!,
    count = data.count;
  const [again, repeat] = useState<string[]>([]);
  const close = () => show("");
  function store(d: Data) {
    save(d);
    try {
      localStorage.pendingGame = JSON.stringify(d);
    } catch {}
    const current = ++revision;
    set("butso", d)
      .then(() => {
        if (current === revision) localStorage.removeItem("pendingGame");
      })
      .catch(() => warn(true));
  }
  function adjust(p: Partial<typeof prefs>) {
    Object.assign(prefs, p);
    update({ ...prefs });
    localStorage.prefs = JSON.stringify(prefs);
  }
  function launch(players: string[]) {
    const next = start(
      players,
      crypto.randomUUID(),
      crypto.getRandomValues(new Uint32Array(1))[0],
      data.avoid,
      data.recent.flat(),
    );
    store({ ...data, g: next, history: [] });
    go("game");
    close();
    sound("snap");
  }
  function send(a: Action) {
    const next = reduce(g, a);
    if (g === next) {
      if (a.type === "swap") show("empty");
      return;
    }
    const history = a.type === "settle" ? data.history : [...data.history, g];
    store({ ...data, g: next, history });
    if (a.type === "clear") sound("stamp");
    if (next.phase === "finale") {
      sound("end");
      if (!prefs.reduced)
        void confetti({
          particleCount: 140,
          spread: 105,
          origin: { y: 0.62 },
          colors: ["#ffb640", "#fff1b3", "#5de2b4", "#ff7969", "#96caff"],
        });
      name("");
      seek(0);
      if (prefs.reduced) go("retell");
    }
  }
  function undo() {
    if (data.history.length) {
      store({
        ...data,
        g: data.history.at(-1),
        history: data.history.slice(0, -1),
      });
      close();
      sound("snap");
    } else show("first");
  }
  function retire(stories = data.stories) {
    const seen = [...data.avoid, ...g.discard, ...g.cards];
    return {
      ...data,
      stories,
      g: undefined,
      history: [],
      recent: [...data.recent, g.seen].slice(-2),
      avoid: [
        ...seen.filter((id) => id < 120).slice(-20),
        ...seen.filter((id) => id >= 120).slice(-10),
      ],
    };
  }
  const active = story || g;
  const entry = active?.row[step];
  function forward() {
    if (step < active.row.length - 1) {
      seek(step + 1);
      sound("snap");
    } else if (story) {
      go("stories");
      read(undefined);
    } else go("save");
  }
  function back() {
    seek(Math.max(0, step - 1));
  }
  function home() {
    go("home");
    close();
    read(undefined);
  }
  function setup() {
    close();
    go("players");
  }
  function play() {
    if (g) {
      if (g.phase === "finale") {
        seek(0);
        go("retell");
      } else go("game");
    } else if (!localStorage.intro) {
      localStorage.intro = "1";
      show("intro");
    } else setup();
  }
  const table = page === "game" && g?.phase !== "deal";
  useEffect(() => {
    if (!table || g.phase !== "finale") return;
    const finish = () => {
      close();
      go("retell");
    };
    const timer = setTimeout(finish, 560);
    window.addEventListener("pointerdown", finish, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", finish);
    };
  }, [table, g?.phase]);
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
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal) return;
      if (e.key === "Escape") {
        if (table) show("menu");
        else if (page === "again") home();
        else if (page === "retell") {
          if (story) {
            go("stories");
            read(undefined);
          } else go("save");
        } else home();
      }
      if (page === "retell") {
        if (e.key === "ArrowLeft") back();
        if (e.key === "ArrowRight") forward();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (page !== "game" || g?.phase !== "deal") return;
    const timers = [120, 250].map((t) =>
      setTimeout(() => sound("snap", 0.6), t),
    );
    return () => timers.forEach(clearTimeout);
  }, [page, g?.phase]);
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
  const item = cards[card];
  const why = g && item ? reason(g, card) : "";
  return (
    <div
      className={"app " + page + (prefs.reduced ? " reduced" : "")}
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) sound("snap", 0.22);
      }}
    >
      {error && (
        <div role="alert">Storage unavailable. Keep this tab open to play.</div>
      )}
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
            <img className="logo" src="./logo.webp" alt="Butso" />
            <div className="tag">A storytelling dice game</div>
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
              <button className="gold play" onClick={play}>
                <Play fill="currentColor" />
                {g ? "Keep going" : "Play"}
              </button>
              <div className="links">
                {g && (
                  <button onClick={() => show("replace")}>
                    <Plus />
                    New story
                  </button>
                )}
                <button onClick={() => go("stories")}>
                  <BookOpen />
                  Our stories
                </button>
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
                  onClick={() => store({ ...data, count: n })}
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
                {colors.slice(0, count).map((c, i) => (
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
            {settings.shake && "DeviceMotionEvent" in window && (
              <small>Shake your phone to roll the dice.</small>
            )}
            <button
              className="gold"
              onClick={() => {
                ask();
                launch(
                  colors.slice(0, count).map((c, i) => names[i]?.trim() || c),
                );
              }}
            >
              Deal cards <ChevronRight />
            </button>
          </main>
        </>
      )}
      {page === "game" &&
        (table ? (
          <Table
            {...{ g, send, undo }}
            menu={() => show("menu")}
            paused={!!modal}
            card={(id) => {
              select(id);
              show("card");
            }}
          />
        ) : (
          <>
            {nav}
            <main className="deal">
              <h2>Your story cards</h2>
              <p>Make both Moments happen, then finish with the Ending.</p>
              <div className="spread">
                {g.cards.map((id, i) => (
                  <article
                    key={id}
                    className={"card " + (i === 2 ? "ending" : "")}
                    style={{ animationDelay: i * 0.1 + "s" }}
                  >
                    <CardTitle id={id} />
                    <span>{cards[id].text}</span>
                    <button onClick={() => send({ type: "swap", id })}>
                      <RefreshCw />
                      Swap
                    </button>
                  </article>
                ))}
              </div>
              <button className="gold" onClick={() => send({ type: "begin" })}>
                Start the story <ChevronRight />
              </button>
            </main>
          </>
        ))}
      {page === "retell" && (
        <main
          className="reader"
          onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const diff = e.changedTouches[0].clientX - swipe.current;
            if (Math.abs(diff) > 50) {
              if (diff < 0) forward();
              else back();
            }
          }}
        >
          <div>
            {story ? story.title : "The end! Retell your story"} · {step + 1} /{" "}
            {active.row.length}
          </div>
          <button key={step} className="scene" onClick={forward}>
            <h2>{entry.link || "Once there was"}…</h2>
            <Picture id={entry.face} />
            {prefs.labels && faces[entry.face].label}
            {entry.clears.map((id) => (
              <small key={id}>
                <Star />
                {cards[id].text}
              </small>
            ))}
          </button>
          <div className="links">
            <button aria-label="Previous" disabled={!step} onClick={back}>
              <ChevronLeft />
            </button>
            <button
              onClick={() => {
                if (story) {
                  go("stories");
                  read(undefined);
                } else go("save");
              }}
            >
              {story ? "Our stories" : "Finish retelling"}
            </button>
            <button aria-label="Next" onClick={forward}>
              <ChevronRight />
            </button>
          </div>
        </main>
      )}
      {(page === "save" || page === "again") && (
        <main className="panel">
          <Feather />
          <h2>
            {page === "save"
              ? "Name your story"
              : title.trim()
                ? "Story saved!"
                : "The end"}
          </h2>
          {page === "save" ? (
            <>
              <input
                aria-label="Story title"
                maxLength={64}
                placeholder="Our adventure"
                value={title}
                onChange={(e) => name(e.target.value)}
              />
              <button
                className="gold"
                onClick={() => {
                  const t = title.trim() || "Our adventure";
                  name(t);
                  repeat(g.players);
                  store(
                    retire([
                      {
                        id: g.id,
                        title: t,
                        date: Date.now(),
                        players: g.players,
                        row: g.row,
                        cards: g.cards,
                      },
                      ...data.stories,
                    ]),
                  );
                  go("again");
                }}
              >
                Save
              </button>
              <button
                onClick={() => {
                  name("");
                  repeat(g.players);
                  store(retire());
                  go("again");
                }}
              >
                Skip
              </button>
            </>
          ) : (
            <>
              <button className="gold" onClick={() => launch(again)}>
                Play again
              </button>
              <button
                onClick={() => {
                  home();
                }}
              >
                Home
              </button>
            </>
          )}
        </main>
      )}
      {page === "stories" && (
        <>
          {nav}
          <main className="panel shelf">
            <BookOpenText />
            <h2>Our stories</h2>
            {!data.stories.length && (
              <p>
                Your first adventure belongs here.
                <br />
                Finish a story and save it to retell together.
              </p>
            )}
            {data.stories.map((s) => (
              <div className="book" key={s.id}>
                <button
                  onClick={() => {
                    read(s);
                    seek(0);
                    go("retell");
                  }}
                >
                  <b>{s.title}</b>
                  <small>{new Date(s.date).toLocaleDateString()}</small>
                  <div>
                    {s.row.slice(0, 4).map((e) => (
                      <Picture key={e.die} id={e.face} />
                    ))}
                  </div>
                </button>
                <button
                  aria-label="Rename"
                  onClick={() => {
                    read(s);
                    name(s.title);
                    show("rename");
                  }}
                >
                  <PenLine />
                </button>
                <button
                  aria-label="Delete"
                  onClick={() => {
                    read(s);
                    show("delete");
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            <small>
              Saved on this device only. Clearing browser data removes your
              stories.
            </small>
          </main>
        </>
      )}
      {modal && (
        <Dialog
          close={() => {
            close();
            read(undefined);
          }}
        >
          {["intro", "help"].includes(modal) && (
            <>
              <Help />
              <button
                className="gold"
                onClick={modal === "intro" ? setup : close}
              >
                {modal === "intro" ? "Let’s play" : "Got it"}
              </button>
              {modal === "intro" && <button onClick={setup}>Skip</button>}
            </>
          )}
          {modal === "menu" && (
            <>
              <h2>Story break</h2>
              <button onClick={undo}>
                <Undo2 />
                Undo
              </button>
              <button onClick={() => show("help")}>
                <CircleHelp />
                How to play
              </button>
              <button onClick={() => show("settings")}>
                <Settings />
                Settings
              </button>
              {mute}
              <button onClick={home}>
                <Home />
                Save & quit
              </button>
            </>
          )}
          {modal === "settings" && (
            <>
              <h2>Settings</h2>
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
          {modal === "replace" && (
            <>
              <h2>Start a new story?</h2>
              <p>This replaces your unfinished story.</p>
              <button
                className="gold"
                onClick={() => {
                  store(retire());
                  setup();
                }}
              >
                New story
              </button>
              <button onClick={close}>Cancel</button>
            </>
          )}
          {modal === "card" && (
            <>
              <CardTitle id={card} />
              <h3>{item.text}</h3>
              {why ? (
                <>
                  <p>{why}</p>
                  {g.pending.includes(card) && (
                    <button
                      onClick={() => {
                        send({ type: "undoClear", id: card });
                        close();
                      }}
                    >
                      Undo clear
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h2>Did it happen?</h2>
                  <button
                    className="gold"
                    onClick={() => {
                      close();
                      send({ type: "clear", id: card });
                    }}
                  >
                    <Check />
                    Yes
                  </button>
                  <button onClick={close}>Not yet</button>
                </>
              )}
            </>
          )}
          {modal === "first" && <p>Nothing to undo yet.</p>}
          {modal === "empty" && <p>You’ve seen every available card.</p>}
          {story && (
            <>
              <h2>
                {modal === "delete" ? "Delete this story?" : "Rename story"}
              </h2>
              {modal === "rename" ? (
                <input
                  aria-label="Title"
                  maxLength={64}
                  value={title}
                  onChange={(e) => name(e.target.value)}
                />
              ) : (
                story.title
              )}
              <button
                className="gold"
                onClick={() => {
                  store({
                    ...data,
                    stories:
                      modal === "delete"
                        ? data.stories.filter((s) => s !== story)
                        : data.stories.map((s) =>
                            s === story
                              ? { ...s, title: title.trim() || s.title }
                              : s,
                          ),
                  });
                  close();
                  read(undefined);
                }}
              >
                {modal === "delete" ? "Delete" : "Save"}
              </button>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
let revision = 0;
get<Data>("butso")
  .catch(() => undefined)
  .then((d) =>
    createRoot(document.getElementById("root")!).render(
      <App
        initial={
          localStorage.pendingGame
            ? JSON.parse(localStorage.pendingGame)
            : d || empty
        }
      />,
    ),
  );
