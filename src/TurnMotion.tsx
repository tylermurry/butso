import { Component, createRef, type ReactNode } from "react";
import type { Game } from "./engine";
import { prefs, knock } from "./sound";

type Props = { game: Game; children: ReactNode };
type Origin = { box: DOMRect; inRow: boolean; node: HTMLElement };
const ease = "cubic-bezier(.32,.02,.18,1)";
const midX = (r: DOMRect) => r.x + r.width / 2;
const midY = (r: DOMRect) => r.y + r.height / 2;

// Both the tray and the story strip clip their contents. Carry the actual
// painting above them, between the measured centers, while crossing that edge.
function carry(from: DOMRect, to: HTMLElement) {
  const end = to.getBoundingClientRect();
  const copy = to.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("in-flight");
  Object.assign(copy.style, {
    left: end.x + "px",
    top: end.y + "px",
    width: end.width + "px",
    height: end.height + "px",
    fontSize: getComputedStyle(to).fontSize,
  });
  document.body.append(copy);
  const dx = midX(from) - midX(end),
    dy = midY(from) - midY(end),
    scale = from.width / end.width;
  const flight = copy.animate(
    [
      { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
      {
        transform: `translate(${dx * 0.51}px,${dy * 0.51 - 25}px) scale(${0.5 + 0.5 * scale}) rotate(-7deg)`,
        offset: 0.49,
      },
      { transform: "translate(0,0) scale(1)" },
    ],
    { duration: 510, easing: ease },
  );
  const hide = to.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 510 });
  function clear() {
    copy.remove();
    hide.cancel();
  }
  flight.onfinish = () => {
    clear();
    knock(0.34);
  };
  flight.oncancel = clear;
  return () => {
    flight.cancel();
    clear();
  };
}

// React calls getSnapshotBeforeUpdate while the previous turn is still on
// screen, so even a quick Done tap starts the flight at the visible location.
export class TurnMotion extends Component<Props> {
  private board = createRef<HTMLElement>();
  private cancelFlight?: () => void;
  private previousDock?: DOMRect;
  private scrollToEnd() {
    const row = this.board.current!.querySelector("footer")!;
    row.scrollLeft = row.scrollWidth;
    row.scrollTop = row.scrollHeight;
  }
  componentDidMount() {
    this.scrollToEnd();
  }
  componentWillUnmount() {
    this.cancelFlight?.();
  }
  getSnapshotBeforeUpdate(prev: Props) {
    const before = prev.game,
      after = this.props.game;
    if (prefs.reduced || before === after || !Element.prototype.animate)
      return null;
    const root = this.board.current!;
    this.previousDock = root.querySelector(".docked")?.getBoundingClientRect();
    const pieces = new Map<string, Origin>();
    root.querySelectorAll<HTMLElement>("[data-piece]").forEach((node) => {
      pieces.set(node.dataset.piece!, {
        box: node.getBoundingClientRect(),
        inRow: !!node.closest("footer"),
        node,
      });
    });
    return pieces;
  }
  componentDidUpdate(
    prev: Props,
    _state: unknown,
    pieces: Map<string, Origin> | null,
  ) {
    const g = this.props.game;
    const rowChanged = prev.game.row.length !== g.row.length;
    if (rowChanged) this.scrollToEnd();
    if (!pieces) return;
    const root = this.board.current!;
    if (this.previousDock && prev.game.phase !== g.phase) {
      const nextDock = root.querySelector<HTMLElement>(".docked");
      const word =
        rowChanged && g.row.length > prev.game.row.length
          ? root.querySelector<HTMLElement>(".beat:last-child .story-word")
          : null;
      const target = nextDock ?? word;
      if (target) {
        target.getAnimations().forEach((a) => a.cancel());
        const start = this.previousDock,
          end = target.getBoundingClientRect();
        const dx = midX(start) - midX(end),
          dy = midY(start) - midY(end);
        if (word) {
          const copy = word.cloneNode(true) as HTMLElement;
          copy.classList.add("in-flight");
          copy.setAttribute("aria-hidden", "true");
          Object.assign(copy.style, {
            left: end.x + "px",
            top: end.y + "px",
            fontSize: getComputedStyle(word).fontSize,
            color: getComputedStyle(word).color,
          });
          document.body.append(copy);
          word.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 390 });
          const anim = copy.animate(
            [
              { transform: `translate(${dx}px,${dy}px) scale(1.5)` },
              { transform: "none" },
            ],
            { duration: 390, easing: ease },
          );
          anim.onfinish = anim.oncancel = () => copy.remove();
        } else {
          target.animate(
            [
              {
                transform: `translate(${dx}px,${dy}px) scale(${start.width / end.width}) rotate(-4deg)`,
              },
              { transform: "rotate(-4deg)" },
            ],
            { duration: 330, easing: ease },
          );
        }
      }
    }
    // Let the next Butso grow out of its roll control while the reserve clears.
    const placeholder = root.querySelector<HTMLElement>(".arriving");
    const roll = root.querySelector(".action .gold");
    if (placeholder && roll && prev.game.phase !== "butsoRoll") {
      const start = roll.getBoundingClientRect(),
        end = placeholder.getBoundingClientRect();
      const dx = midX(start) - midX(end),
        dy = midY(start) - midY(end);
      placeholder.animate(
        [
          {
            transform: `translate(${dx}px,${dy}px) scale(.12) rotate(32deg)`,
            opacity: 0,
          },
          { opacity: 1, offset: 0.32 },
          {
            transform: "translate(0,-5px) scale(1.03) rotate(-2deg)",
            offset: 0.84,
          },
          { transform: "none" },
        ],
        { duration: 435, delay: 135, fill: "backwards", easing: ease },
      );
    }
    const targets = root.querySelectorAll<HTMLElement>("[data-piece]");
    for (const node of targets) {
      const id = node.dataset.piece!;
      const origin = pieces.get(id);
      pieces.delete(id);
      const inRow = !!node.closest("footer");
      if (inRow && origin?.inRow) continue;
      if (origin && origin.inRow !== inRow) {
        this.cancelFlight?.();
        this.cancelFlight = carry(origin.box, node);
        continue;
      }
      if (!origin) {
        if (g.phase === "roundRoll" && !inRow)
          node.animate(
            [
              {
                transform: "translateY(-110%) scale(.3) rotate(20deg)",
                opacity: 0,
              },
              { transform: "none", opacity: 1 },
            ],
            { duration: 390, delay: 120, fill: "backwards", easing: ease },
          );
        continue;
      }
      if (prev.game.phase === g.phase && prev.game.pick === g.pick) continue;
      // Picture physics already ends at full grid size.
      if (prev.game.phase === "roundRoll" && g.phase === "pick") continue;
      node.getAnimations().forEach((a) => a.cancel());
      const end = node.getBoundingClientRect();
      const dx = midX(origin.box) - midX(end),
        dy = midY(origin.box) - midY(end);
      const scale = origin.box.width / end.width;
      if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01)
        continue;
      node.animate(
        [
          { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
          { transform: "none" },
        ],
        {
          duration: g.phase === "tell" ? 340 : 460,
          easing: ease,
          delay:
            prev.game.phase === "butsoRoll" && g.phase === "pick" ? 130 : 0,
          fill: "backwards",
        },
      );
    }
    // Unused dice leave the tray at a round change.
    if (g.phase === "roundRoll")
      for (const { node, box, inRow } of pieces.values()) {
        if (inRow) continue;
        const die = node.cloneNode(true) as HTMLElement;
        die.classList.add("in-flight");
        die.setAttribute("aria-hidden", "true");
        Object.assign(die.style, {
          left: box.x + "px",
          top: box.y + "px",
          width: box.width + "px",
        });
        document.body.append(die);
        const exit = die.animate(
          [
            { transform: "none", opacity: 1 },
            {
              transform: "translateY(70%) scale(.25) rotate(-16deg)",
              opacity: 0,
            },
          ],
          { duration: 250 },
        );
        exit.onfinish = exit.oncancel = () => die.remove();
      }
  }
  render() {
    return (
      <main ref={this.board} className="table">
        {this.props.children}
      </main>
    );
  }
}
