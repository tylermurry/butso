import hooks from "./content/hooks.json";
import { faces, type Turn, type Link } from "./engine";
const paths = [
  [
    "Who joins in?",
    "How does this help an old friend?",
    "What secret comes out?",
    "Who tries to stop it?",
    "What goes missing in the confusion?",
    "Why is this exactly what the villain wanted?",
  ],
  [
    "Where does it lead?",
    "Who has been waiting for this?",
    "What new talent does someone discover?",
    "What scares everyone away?",
    "How does this spoil the plan?",
    "Why must nobody find out?",
  ],
  [
    "What lies just beyond?",
    "Who knows a shortcut?",
    "What do they find here together?",
    "Why can’t they get back?",
    "What suddenly blocks the way?",
    "Who got here first?",
  ],
  [
    "What can they make with it?",
    "How does it solve an old problem?",
    "Who knows what it’s worth?",
    "What breaks at the worst moment?",
    "Why does everyone want it?",
    "What happens when it vanishes?",
  ],
  [
    "What changes for the better?",
    "Who comes to help?",
    "What new possibility opens up?",
    "What happens if it never stops?",
    "Who gets left behind?",
    "What must they give up to put things right?",
  ],
  [
    "Who understands why?",
    "What brings everyone together?",
    "What do they finally admit?",
    "Who takes it the wrong way?",
    "Why does a friend walk away?",
    "What promise is broken?",
  ],
];
const special: Record<string, string[]> = {
  dragon: [
    "A dragon offers a ride. Where does it take them?",
    "The dragon recognizes an old friend. Who?",
    "The dragon shares a secret about its treasure.",
    "The dragon is terrified of something tiny. What?",
    "A dragon blocks the path. What does it want?",
    "One fiery hiccup destroys something precious. What was it?",
  ],
  teapot: [
    "Steam from the teapot draws a map.",
    "The teapot pours everyone’s favorite memory.",
    "A tiny guest climbs out of the teapot.",
    "The teapot whistles whenever someone lies.",
    "The last drop of tea puts someone to sleep.",
    "The teapot has a crack. What escapes?",
  ],
};
export function prompts(id: number, link: Link) {
  const label = faces[id].label;
  const hook = hooks[label as keyof typeof hooks];
  const family = Math.floor(id / 60);
  const detail = "“" + label + "”";
  const extra = [
    [
      `Give ${detail} a secret talent. How does it save the day?`,
      `Someone is pretending to be ${detail}. What gives them away?`,
    ],
    [
      `Follow the tracks of ${detail}. What do they reveal?`,
      `What if ${detail} refuses to let anyone pass?`,
    ],
    [
      `What does ${detail} reveal by moonlight?`,
      `What if ${detail} starts fading from everyone’s memory?`,
    ],
    [
      `Give ${detail} a magical power. Who learns to use it?`,
      `What if everyone is chasing the very last ${detail}?`,
    ],
    [
      `How could ${detail} bring two strangers together?`,
      `What makes ${detail} happen all over again?`,
    ],
    [
      `Who remembers ${detail} from a dream? What happens next?`,
      `What if ${detail} was a warning everyone missed?`,
    ],
  ][family];
  const options =
    special[label] ??
    paths[family].map((_, i) => {
      const slot = i % 3,
        side = i < 3 ? 0 : 1;
      return slot === 2
        ? extra[side]
        : hook[slot] + ". " + paths[family][side * 3 + ((id + slot) % 3)];
    });
  return options.slice(link === "BUT" ? 3 : 0, link === "BUT" ? 6 : 3);
}
export function suggestions(t: Turn) {
  const ids = t.selected.length ? t.selected : t.pictures;
  const single = ids.flatMap((id) =>
    prompts(id, t.link).map((text) => ({ ids: [id], text })),
  );
  if (t.selected.length < 2) return single;
  const pairs = ids.flatMap((id, i) =>
    ids.slice(i + 1).flatMap((other) => {
      const [a, b] = [id, other].map((k) => "“" + faces[k].label + "”");
      const options =
        t.link === "BUT"
          ? [
              `They must choose between ${a} and ${b}. What will they lose?`,
              `Every time ${a} appears, ${b} disappears. Why?`,
              `They expected ${a}. Instead they got ${b}. What goes wrong?`,
            ]
          : [
              `Start with ${a}. How does it lead them to ${b}?`,
              `A dream connects ${a} and ${b}. What comes true?`,
              `How could ${a} and ${b} work together to help a friend?`,
            ];
      return options.map((text) => ({ ids: [id, other], text }));
    }),
  );
  return [...pairs, ...single];
}
export function ideaDeck(t: Turn) {
  const deck = suggestions(t);
  const shuffled = deck
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.item);
  if (t.selected.length > 1) {
    const i = shuffled.findIndex((x) => x.ids.length > 1);
    shuffled.unshift(...shuffled.splice(i, 1));
  }
  return shuffled;
}
