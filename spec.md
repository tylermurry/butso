> Historical prototype specification. See README.md for the current Story Dice rules, timer, and privacy behavior.

# Butso: Build Specification

*Working title. "Butso" is the BUT/SO die that drives every story.*

Butso is a cooperative storytelling game for 2 to 6 people sharing one screen. Players shake the phone (or throw the dice on a desktop) to roll picture dice, then use them to tell one story together, out loud. The group clears two Moment cards and then an Ending card. Nobody wins and nobody loses.

Contents: 1 Principles · 2 Rules · 3 Screens · 4 Rolling · 5 Responsive layout · 6 Look, sound and feel · 7 Architecture · 8 Data and state · 9 Dealing and dice selection · 10 Accessibility and privacy · 11 Tests · 12 Build order · 13 Out of scope · Appendix A Dice · Appendix B Cards

---

## 1. Principles

When a decision isn't covered here, use these, in order.

1. **The story happens in the room, not on the screen.** The app rolls, shows and remembers. It never writes, judges or times the story.
2. **An 8-year-old can run it.** Every picture has a word, every screen has one obvious next action, and the rules take under a minute to learn.
3. **The roll is the toy.** Shaking the dice must feel so good that kids want to do it for no reason. Spend polish here first.
4. **No failing.** No scores, timers, eliminations or "wrong" messages.
5. **Fast to the first sentence.** From opening the app to the first roll in under 20 seconds.

## 2. Rules

### 2.1 Definitions

| Term | Meaning |
|---|---|
| Picture die | A six-sided die with six related pictures. There are 60 (Appendix A). |
| The Butso | A special die: three sides say SO, three say BUT. |
| Moment card | Something that must happen in the story. Two per game. |
| Ending card | How the story must finish. One per game. |
| The Tray | The picture dice available this round. |
| The Row | Every die used so far, in order. It is the picture of the story. |
| Round | Every player takes one turn. |

### 2.2 Setup

1. Choose the number of players, 2 to 6. Names are optional; each player gets a color.
2. Deal two Moments and one Ending, face up. All three belong to the whole group.
3. Before the first roll, any card can be swapped for a new one, as often as the group likes.
4. The youngest player goes first. (The app says so; it does not ask ages.)

### 2.3 A round

1. The round's first player rolls **players + 2** picture dice into the Tray.
2. Each player takes a turn, in order (2.4).
3. After the last turn, unpicked dice return to the pool. Used dice stay in the Row and do not come back this game.
4. The starting player moves along one seat, and a new round begins.

### 2.4 A turn

1. **Roll the Butso.** The first turn of the game skips this. That player starts with "Once there was..."
2. **Pick one die** from the Tray.
3. **Say the Butso's word, then add a sentence or two** using the picture. The word connects to whatever was *just* said:
   - **SO**: this happens *because of* what was just said.
   - **BUT**: this *gets in the way of* what was just said.
4. **If the sentence made a card happen, clear it.**
5. **Done.** The die joins the Row with its SO or BUT.

### 2.5 Clearing cards

- Only **one card per round**, by any player.
- The two Moments can be cleared in either order. The Ending is locked until both are cleared.
- The group decides whether a card happened. The app never asks for proof.
- **Home stretch:** from round 6 onward, the one-per-round limit is lifted so a long story can finish.
- Clearing the Ending ends the game immediately, even mid-round.

The shortest possible game is therefore three rounds.

### 2.6 Table rules (shown in How to Play, never enforced)

- You can add to or complicate anyone's idea, but you can't cancel it.
- If someone says "and then," everybody yells **"AND THEN?!"** and that player fixes it with a "so" or a "but."
- Pictures can mean anything. A crown can be a king, a tooth, or being bossy.

### 2.7 Example

> *Moment: "Someone has to hide in a very small space."*
>
> 🐐 **Once there was** a goat who lived in a lighthouse.
> **SO** 👑 he declared himself king of the sea.
> **BUT** 🚢 a ship crashed into his kingdom, and the captain said she was the real queen.
> **SO** 🫖 he hid inside a teapot until she went away. *(Moment cleared!)*

## 3. Screens

### 3.1 Home

- Title, with a few dice resting on a table that react to being tapped, dragged or tilted.
- Primary button: **Play**. If a game is in progress: **Keep going**, with **New story** secondary.
- Smaller: **Our stories**, **How to play**, **Settings**.

### 3.2 Players

- Big 2 to 6 selector. The last choice is remembered.
- Optional names, collapsed by default. Default labels are the player colors.
- The button that leaves this screen also requests motion permission where needed (4.2).

### 3.3 The Deal

- Three cards flip over one at a time with a satisfying snap.
- Each has a small **Swap** button.
- Button: **Start the story**.

### 3.4 The Table (main screen)

One screen with these persistent parts:

- **Cards:** all three always visible. Cleared cards look stamped. The Ending shows a small lock until it is available.
- **Tray:** the 3D dice area, and the largest thing on screen.
- **Row:** the story so far, scrolled to the newest die, with SO and BUT between dice.
- **Turn banner:** whose turn it is, in their color, plus one short instruction.
- **Menu:** undo, how to play, sound, quit.

| Phase | Banner | What the player does |
|---|---|---|
| Round roll | "Shake to roll the dice!" | Rolls picture dice |
| Butso roll | "Shake the Butso!" | Rolls the Butso |
| Pick | "Pick a die" | Taps a die |
| Tell | "SO..." / "BUT..." / "Once there was..." | Tells the story, optionally clears a card, taps **Done** |

**Tell phase details**

- The picked die rises and grows until its picture and label can be read across a table. The connecting word sits above it, very large.
- Tapping a different Tray die switches the pick. Nothing is locked in until **Done**.
- Cards that can be cleared glow softly. Tapping one opens a single confirmation: **"Did it happen?" Yes / Not yet**.
- After a card is cleared this round, the others rest until next round. Tapping one says "One card per round."
- Clearing the Ending goes straight to the finale and also commits the die.

### 3.5 Finale

1. A short celebration (confetti, sound).
2. **Retell mode:** the whole Row plays back one die at a time, full screen, with its SO or BUT and a mark where each card was cleared. Tap, swipe or arrow keys to step. The group retells the story together.
3. **Name your story:** a text field and **Save**. Skippable.
4. **Play again** (same players) or **Home**.

### 3.6 Our stories

A shelf of saved stories, each showing its title, date and first few pictures. Opening one enters Retell mode. Stories can be renamed and deleted (with a confirmation).

### 3.7 How to play

Four illustrated steps, one sentence each: roll, pick, "so" or "but," clear the cards. Then the three table rules from 2.6. Always reachable, and offered once on first launch with **Skip**.

### 3.8 Settings

Sound volume, vibration (only where supported), shake sensitivity (gentle / normal / wild), shake on/off, reduced motion (follows the system by default), and picture labels on/off (on by default).

## 4. Rolling

This is the heart of the product. Build it first and tune it on real devices.

### 4.1 Input methods

| Device | Main | Always available |
|---|---|---|
| Phone, tablet | Shake | Flick dice with a finger; **Roll** button |
| Desktop | Grab the dice with the mouse, shake them around and throw | **Roll** button; Space |

Every device supports every method it can detect. A visible **Roll** button is always present, so shake is never required.

### 4.2 Motion permission

- `DeviceMotionEvent` needs HTTPS. iOS Safari also needs `DeviceMotionEvent.requestPermission()`, called from a user tap.
- Request it from the button that leaves the Players screen, after one line of explanation: "Shake your phone to roll the dice."
- If denied, unsupported, or no events arrive within one second, switch silently to touch and button controls and change the banner to "Flick or tap to roll." Never nag.
- Do not detect support by user agent. Desktop browsers can expose the API and never send events.

### 4.3 Shake feel

- Dice respond **while** the phone is moving, not after. Feed smoothed device acceleration into the physics world as a changing force so the dice rattle against the tray walls.
- A shake begins when gravity-free acceleration passes a threshold (start at 12 m/s², tune per sensitivity setting) with at least two direction changes within 500 ms.
- A shake ends after 350 ms below 4 m/s². Gravity then returns to normal and the dice settle.
- If `acceleration` is null, derive it from `accelerationIncludingGravity` with a high-pass filter.
- Correct for screen orientation so the dice move the way the hand does.
- Accept shake input only in the two roll phases. Ignore it for 600 ms after a phase change, so passing the phone does not trigger a roll.
- Shaking can rotate the phone. A rotation during a roll must not restart it, lose dice or reset the scene. Defer relayout until the dice settle.

### 4.4 Settling and results

- **The physics decides the result.** The upward face when a die comes to rest is the face rolled. Never swap a face the players can see.
- Give each die a uniformly random starting orientation and spin, so a weak shake is still fair.
- A die is settled when its linear and angular speeds stay under a small threshold for 250 ms.
- A die leaning on a wall or another die (top face more than 10° from level) gets a small nudge. After two nudges, re-throw only that die.
- Hard limit: 4 seconds after release, everything is resolved.
- Invisible walls and a ceiling keep dice in the tray. Any die that escapes is dropped back in.
- After settling, dice glide into a tidy, evenly spaced arrangement, picture side up and upright to the viewer.

### 4.5 The Butso

Larger than the picture dice, with a distinct shape treatment and color. SO and BUT differ by color, word and pattern, never color alone. It rolls alone at the front of the tray while the picture dice slide back but stay visible. Target: under 2 seconds from release to result.

## 5. Responsive layout

One codebase, one set of rules, three layouts. Choose the layout from the **available space**, not the device type.

| Layout | When | Arrangement |
|---|---|---|
| Compact | Width under 700 px, portrait | Cards across the top; Tray in the middle; Row as a scrolling strip; action button at the bottom |
| Short | Height under 500 px (phone on its side) | Cards in a narrow left column; Tray in the center; Row and action in a right column |
| Wide | Everything else | Cards in a left panel; large Tray in the center; Row along the bottom, wrapping to two lines if needed |

**Requirements**

- Works from 320 × 568 up to 3840 × 2160 with no page scrolling on the Table screen. Only the Row scrolls.
- On very large screens, content **grows**. Do not leave a phone-sized column in the middle of a monitor. Size type and controls with `clamp()` and container queries. Cap reading text at about 70 characters per line.
- The Tray canvas fills its area at any aspect ratio. Set the camera distance from the tray's bounding box so that every die is visible for all counts, 4 to 8, at every size.
- Tray wall positions match the visible area, so dice bounce off the edge of what players see.
- On the smallest supported screen, a settled die is at least 64 px wide and its label is at least 14 px.
- In Compact, cards may shorten to two lines; tapping one shows it full size.
- Respect safe areas (notches, home indicator) and use `dvh`, so mobile browser bars do not cover the action button.
- Resizing the window or rotating the device at any moment keeps the full game state.
- Touch targets are at least 48 × 48 px. Hover effects are extras and never carry information.
- Cap the render pixel ratio at 2.

## 6. Look, sound and feel

### 6.1 Direction

**A wooden game table at bedtime.** Warm lamplight, chunky painted dice, thick cards with rounded corners. It should look like a treasured physical game rather than an app. Avoid neon, gradients behind text, mascots and pop-ups.

- **Dice:** rounded wooden cubes with painted faces. Each family has its own body color so a roll looks lively. Soft shadows, visible weight.
- **Pictures:** one consistent illustration set. Start with an open-licensed emoji set bundled as SVG (Fluent Emoji, Noto Emoji or OpenMoji). Confirm the license and that every picture in Appendix A exists before choosing. **Never render system emoji**, because they look different on every device.
- **Labels:** the label appears under the die once it settles, not on the die itself.
- **Type:** one characterful display face for titles and SO/BUT, and one very legible face for everything else. Bundle both.

### 6.2 Sound

Recorded, not synthetic: dice on wood (at least 8 variations, volume tied to impact force), card snap, card stamp, a different short sound for SO (rising) and BUT (a comic "uh-oh"), and a warm finale. No background music. Limit simultaneous impact sounds to avoid a wall of noise. Unlock audio on the first tap.

### 6.3 Vibration

Light ticks on impacts and a thump when a card is cleared, using the Vibration API where it exists. iOS Safari does not support it, so vibration is always an extra and sound must carry the feeling alone.

### 6.4 Motion

Interface transitions take 150 to 300 ms. The player never waits on a decorative animation: any tap finishes it.

## 7. Architecture

**A single installable web app (PWA) for phone, tablet and desktop.** It gives one codebase, no app store, and a link anyone can open.

| Concern | Choice | Reason |
|---|---|---|
| Language | TypeScript, strict | Safe refactoring of rules and content |
| UI | React + Vite | Well understood, fast to iterate |
| 3D | Three.js via React Three Fiber | Mature, runs on all targets |
| Physics | Rapier (WASM) | Fast and stable for small rigid bodies |
| Game rules | Pure reducer, no UI imports | Fully testable, easy undo |
| Storage | IndexedDB through a small wrapper | Saved stories and the current game |
| Offline | Service worker, precached assets | Works in the car or a cabin |
| Tests | Vitest, Playwright | Rules and layouts |

Use current stable versions and check them at build time.

```
src/
  engine/      rules, state machine, dealing, dice selection (pure TypeScript)
  content/     dice.json, cards.json, schema and validator
  dice3d/      scene, physics, face reading, throw and shake forces
  input/       motion, pointer, keyboard; all emit the same roll events
  screens/     Home, Players, Deal, Table, Finale, Stories, HowTo, Settings
  ui/          shared components, layout, theme
  storage/     current game, saved stories, history, settings
  audio/       sound pools and haptics
```

**Boundaries that matter**

- The engine never touches the DOM, Three.js, timers or `Math.random`. Randomness comes in through a seeded generator, and physics results come in as events.
- All input methods produce the same events: `rollStart`, `rollForce(vector)`, `rollRelease(velocity)`.
- The physics loop does not trigger React renders. React hears only about settled results.

**Performance budget**

- 60 fps with 8 dice on a mid-range phone about four years old; never below 30.
- Initial download under 5 MB compressed, interactive in under 3 seconds on 4G.
- Use a texture atlas for faces and share one die geometry.
- Stop rendering when nothing is moving, and pause when the tab is hidden.
- If WebGL or WASM is unavailable, fall back to a simple 2D roll. The game must stay fully playable.

**Keeping the screen awake:** use the Screen Wake Lock API during a game where supported, and re-acquire it when the tab becomes visible.

## 8. Data and state

```ts
type Family = 'who' | 'creature' | 'place' | 'thing' | 'force' | 'heart';
type Link = 'start' | 'so' | 'but';

interface Face   { id: string; emoji: string; label: string }
interface Die    { id: string; family: Family; faces: Face[] }   // exactly 6 faces
interface Card   { id: string; kind: 'moment' | 'ending'; group: string; text: string }
interface Player { id: string; name?: string; color: string }

interface RowEntry {
  dieId: string; faceId: string; link: Link;
  playerId: string; round: number; clearedCardId?: string;
}

interface Game {
  schemaVersion: number;
  id: string;
  seed: number;
  players: Player[];
  moments: [Card, Card];
  ending: Card;
  clearedIds: string[];
  round: number;               // starts at 1
  turnInRound: number;         // starts at 0
  phase: 'deal' | 'roundRoll' | 'butsoRoll' | 'pick' | 'tell' | 'finale';
  tray: { dieId: string; faceId?: string }[];
  butso?: 'so' | 'but';
  pickedDieId?: string;
  pendingClearId?: string;
  row: RowEntry[];
  restingDieIds: string[];     // unpicked last round
}

interface SavedStory {
  id: string; title: string; savedAt: string;
  players: Player[]; cards: Card[]; row: RowEntry[];
}
```

### 8.1 State machine

| Phase | Event | Next | Notes |
|---|---|---|---|
| deal | `swapCard(id)` | deal | Never deals a card already on the table |
| deal | `begin` | roundRoll | Tray dice are selected |
| roundRoll | `diceSettled(faces)` | pick, if first turn of the game; otherwise butsoRoll | |
| butsoRoll | `butsoSettled(so/but)` | pick | |
| pick | `pickDie(id)` | tell | |
| tell | `pickDie(id)` | tell | Changes the pick |
| tell | `clearCard(id)` | tell, or finale if it is the Ending | Rejected if not allowed by 2.5 |
| tell | `unclearCard` | tell | Fixes a mistaken tap |
| tell | `done` | butsoRoll, or roundRoll after the last turn | Die moves to the Row |

- The current player's seat is `(round - 1 + turnInRound) mod playerCount`.
- Illegal events are ignored, and logged in development.
- **Undo** steps back through player decisions, one at a time. It never re-rolls: undoing a pick returns to the same settled dice.
- Save the game after every event. Reopening the app offers **Keep going** in the same phase. A roll in progress when the app closed is simply rolled again.

## 9. Dealing and dice selection

### 9.1 Choosing the Tray

Choose `players + 2` dice at random from the pool, where the pool is all dice except those in the Row and those resting (unpicked last round). Then require:

1. At least one die from **who** or **creature**.
2. At least one die from **force** or **heart**, so something can always go wrong or be felt.
3. No more than two dice from any one family.

Prefer dice not seen in the last two games (weight 1.0, against 0.35 for recently seen). If the constraints cannot be met, relax them in this order: recent weighting, resting dice, rule 3, rule 2, rule 1. A valid Tray must always be produced.

### 9.2 Dealing cards

- Two Moments from two **different** groups, plus one Ending from any group.
- Avoid the last 20 Moments and 10 Endings dealt.
- Swapped-away cards do not return in the same game.

### 9.3 Fairness

Every face is equally likely and the Butso is a true 50/50. Do not smooth out streaks. Four BUTs in a row is a great story.

### 9.4 Adding content

Content lives only in the JSON files. A validator runs in tests and at build time and fails on: a die without exactly six faces, a repeated picture or label across all dice, a missing illustration, a label over 24 characters, a card over 90 characters, or a duplicate card.

**Writing new cards:** a card is a *moment*, not an object. It must fit any story, avoid naming a particular character or place, and be reachable in one sentence. Keep everything comfortable for an 8-year-old: peril and mischief are good; gore, weapons, death and cruelty are not.

## 10. Accessibility and privacy

- WCAG 2.2 AA contrast. Color is never the only signal.
- Fully playable by keyboard: Space rolls, arrows and Enter pick, Tab reaches everything, Escape closes.
- Settled dice have real buttons in the DOM over the canvas, labeled for example "Teapot, pick this die." Results and turn changes are announced through a polite live region.
- Reduced motion replaces the tumble with a quick fade to the result and removes confetti.
- Text scales to 200% without loss of function.
- **Privacy:** no accounts, analytics, ads, network calls after loading, microphone or camera. Everything stays on the device. Saved stories can be lost if browser data is cleared, so say so once on the Our stories screen.

## 11. Tests and acceptance

**Engine (automated)**

- 10,000 simulated games for each player count, 2 to 6, all reach the finale without an illegal state.
- Tray size is always players + 2, with no die repeated in a Tray or reused from the Row.
- Before round 6, two cards can never be cleared in one round. The Ending can never be cleared before both Moments.
- The first turn never has a Butso. Every later turn always does.
- Undo followed by the same choices gives an identical state.
- 60,000 simulated throws show no face bias (chi-squared, p > 0.01).

**Layout (Playwright screenshots at 4 and 8 dice)**

320 × 568, 390 × 844, 844 × 390, 820 × 1180, 1280 × 720, 1920 × 1080 and 3840 × 2160. All dice, all three cards and the action button must be visible, with no overlap and no page scroll. Resize through every size mid-game without losing state.

**Real devices (manual)**

- iPhone Safari, both in the browser and installed to the Home Screen; Android Chrome; an iPad; desktop Chrome, Safari and Firefox.
- Shake works, and denying permission still leaves a complete game.
- Passing the phone around the table for a full game causes no accidental rolls.
- Airplane mode after the first load: a full game works.

**The test that matters:** an 8-year-old and an 11-year-old play a full game with no adult touching the screen, and one of them asks to play again.

## 12. Build order

Each milestone ends in something playable.

1. **The roll.** One screen, dice with real faces, shake, throw, button, settle, sound. Test on a real phone and a desktop. *Do not continue until it is fun by itself.*
2. **The game.** Engine with tests, all content, plain versions of Players, Deal and Table. Play a full game with the family here, and adjust the rules before polishing.
3. **Every screen size.** The three layouts, screenshot tests, rotation and resizing.
4. **The finish.** Finale, Retell mode, saved stories, How to Play, resume and undo.
5. **The polish.** Art direction, sound mix, vibration, accessibility pass, offline install, performance.

**Questions to answer at the milestone 2 family test**

- Is players + 2 the right number of dice?
- Do kids understand SO and BUT without help?
- Is one card per round frustrating, or does it build anticipation?
- Does the group enjoy the retelling, or skip it?

## 13. Out of scope for version 1

- Dice related to earlier picks. The Row stores everything needed to try this later.
- Each player on their own phone, online play, accounts and sync.
- AI-written stories, voice recording and transcription.
- Scoring, timers, streaks and achievements.
- Themed packs, a custom card editor and an app store release.

---

## Appendix A: Picture dice

60 dice, 360 pictures. Format: `die-id | picture label | ...`. The die's family is the heading above it. Convert this directly to `content/dice.json`.

### Family: who

```text
royalty | 👸 princess | 🤴 prince | 👑 crown | 💂 royal guard | 🃏 trickster | 🎺 royal trumpet
legends | 🦸 superhero | 🦹 supervillain | 🥷 ninja | 🕵️ detective | 🧙 wizard | 🧚 fairy
monsters | 🧛 vampire | 🧟 zombie | 🧞 genie | 👹 ogre | 👻 ghost | 👾 space monster
workers | 👩‍🚀 astronaut | 👨‍🍳 chef | 👩‍🚒 firefighter | 👨‍🌾 farmer | 👩‍🔬 scientist | 👨‍🎨 artist
helpers | 👩‍⚕️ doctor | 👨‍✈️ pilot | 👩‍🏫 teacher | 👨‍🔧 mechanic | 👩‍⚖️ judge | 👷 builder
family | 👵 grandma | 👴 grandpa | 👶 baby | 🧒 kid | 👭 sisters | 🧔 bearded stranger
visitors | 👽 alien | 🤖 robot | 🧜 mermaid | 🧝 elf | 🤠 cowboy | 🤡 clown
daredevils | 🏄 surfer | 🧗 climber | 🤹 juggler | 🏇 jockey | 🤿 deep-sea diver | 🚴 cyclist
mysteries | 🥸 bad disguise | 🤫 secret keeper | 👥 two shadows | 👣 strange footprints | 👀 someone watching | 🗣️ mystery voice
performers | 🎤 singer | 🕺 dancer | 🥁 drummer | 🎻 violinist | 🎬 movie director | 🧑‍🤝‍🧑 best friends
```

### Family: creature

```text
farmyard | 🐐 goat | 🐄 cow | 🐖 pig | 🐓 rooster | 🐑 sheep | 🐎 horse
jungle | 🦁 lion | 🐒 monkey | 🐅 tiger | 🐘 elephant | 🦍 gorilla | 🦜 parrot
ocean | 🐙 octopus | 🦈 shark | 🐋 whale | 🐬 dolphin | 🦀 crab | 🐡 pufferfish
forest | 🦉 owl | 🦊 fox | 🐻 bear | 🦌 deer | 🦔 hedgehog | 🐺 wolf
tiny | 🐜 ant | 🐝 bee | 🐞 ladybug | 🦋 butterfly | 🕷️ spider | 🐌 snail
legendary | 🐉 dragon | 🦄 unicorn | 🦖 T. rex | 🦕 long-neck dinosaur | 🐲 baby dragon | 🦤 dodo
pets | 🐈 cat | 🐕 dog | 🐹 hamster | 🐇 rabbit | 🐠 fish | 🐢 turtle
birds | 🦅 eagle | 🦚 peacock | 🦩 flamingo | 🐧 penguin | 🦢 swan | 🦆 duck
slippery | 🐍 snake | 🐸 frog | 🐊 crocodile | 🦎 lizard | 🦑 squid | 🪱 worm
oddballs | 🦥 sloth | 🦘 kangaroo | 🦙 llama | 🦨 skunk | 🐼 panda | 🦝 raccoon
```

### Family: place

```text
grand | 🏰 castle | 🏛️ ancient palace | 🏟️ stadium | 🎪 circus | 🗿 giant stone head | 🎡 Ferris wheel
wild | 🏔️ mountain | 🌋 volcano | 🏜️ desert | 🏝️ tiny island | 🌲 deep forest | 🕳️ bottomless hole
town | 🏫 school | 🏥 hospital | 🏦 bank | 🏪 corner shop | 🏨 hotel | 🏭 factory
home | 🛏️ bed | 🚪 door | 🛁 bathtub | 🪟 window | 🪜 ladder | 🛋️ couch
sky | 🌙 moon | ☁️ cloud | 🌈 rainbow | 🪐 ringed planet | ⭐ star | ☀️ sun
space | 🚀 rocket | 🛸 flying saucer | 🛰️ satellite | ☄️ comet | 🌌 galaxy | 🌍 Earth
expedition | 🗺️ map | 🧭 compass | ⛺ tent | 🔦 flashlight | 🎒 backpack | 🔥 campfire
water | ⚓ anchor | ⛵ sailboat | 🚢 ship | 🌊 giant wave | 🛶 canoe | 🏖️ beach
hidden | 🏚️ haunted house | 🗝️ old key | 🪞 mirror | 🕸️ cobweb | 🕯️ candle | 📜 ancient scroll
roads | 🚂 train | 🌉 bridge | 🚦 traffic light | 🛤️ train tracks | 🚇 subway | 🪧 mystery sign
```

### Family: thing

```text
treasure | 💎 diamond | 💰 bag of gold | 🏆 trophy | 💍 ring | 🪙 lucky coin | 🏺 ancient vase
kitchen | 🥄 spoon | 🍳 frying pan | 🧂 salt | 🫖 teapot | 🥣 mystery soup | 🧊 ice cube
dessert | 🎂 cake | 🍩 donut | 🍦 ice cream | 🍪 cookie | 🍭 lollipop | 🍫 chocolate
lunch | 🍕 pizza | 🌮 taco | 🍔 burger | 🍝 spaghetti | 🌭 hot dog | 🧀 cheese
garden | 🍌 banana | 🥦 broccoli | 🍉 watermelon | 🥕 carrot | 🍄 mushroom | 🌽 corn
rides | 🚗 car | 🚲 bicycle | 🚁 helicopter | 🛹 skateboard | 🚜 tractor | 🛴 scooter
machines | 🚒 fire truck | 🚌 bus | 🏎️ race car | ✈️ airplane | 🚤 speedboat | 🚡 cable car
tools | 🔨 hammer | 🪛 screwdriver | 🧲 magnet | 🔧 wrench | 🪚 saw | 🧰 toolbox
gadgets | 📱 phone | 📷 camera | 📻 radio | 🔭 telescope | 🎮 video game | 💡 light bulb
clothes | 🎩 top hat | 👟 sneaker | 🧦 socks | 🧥 coat | 👓 glasses | 👗 fancy dress
toys | 🧸 teddy bear | 🪁 kite | 🪀 yo-yo | 🧩 puzzle piece | 🪆 nesting doll | 🎯 bullseye
messages | ✉️ letter | 📦 package | 📖 book | 📝 to-do list | 🔔 bell | 📞 telephone
party | 🎈 balloon | 🎁 present | 🎉 party popper | 🎭 masks | 🪩 disco ball | 🎆 fireworks
odds-and-ends | ☂️ umbrella | 🧹 broom | 🪣 bucket | 🧻 toilet paper | 🪑 chair | 🧽 sponge
```

### Family: force

```text
weather | 🌪️ tornado | ⛈️ thunderstorm | ❄️ snow | 🌫️ thick fog | 💨 gust of wind | 🌧️ endless rain
magic | 🪄 magic wand | 🔮 crystal ball | 🧪 potion | ✨ sparkles | 🍀 good luck | 🌀 portal
time | ⏰ alarm clock | ⏳ running out of time | 📅 special day | 🕰️ old clock | 🌅 sunrise | 🌑 darkest night
trouble | 🚨 alarm | 🪤 trap | ⛓️ chains | 🔒 locked | 🧨 firecracker | 💥 crash
warnings | ⚠️ danger | 🛑 stop | 🚧 road closed | ❓ big question | 🆘 call for help | ❌ wrong answer
changes | 🥚 egg | 🐛 caterpillar | 🌱 sprout | 🔄 swapped places | 🪫 out of power | 📈 growing fast
chance | 🎲 gamble | 🎟️ golden ticket | 🏁 finish line | 🥇 first place | 🔢 secret code | 🧮 counting
gross | 💩 poop | 🤧 giant sneeze | 🤢 feeling sick | 🦠 germs | 🗑️ trash can | 👃 weird smell
surprises | 📢 loud announcement | 🫧 bubbles | 🪨 falling rock | 🧵 loose thread | 🎢 wild ride | 🤯 mind blown
```

### Family: heart

```text
happy | 😂 laughing fit | 🥰 falling in love | 😎 too cool | 🤩 amazed | 😌 relieved | 🥳 celebrating
upset | 😭 crying | 😡 furious | 😱 terrified | 😳 embarrassed | 😤 stubborn | 🥺 begging
moods | 😴 asleep | 🤔 suspicious | 🤪 silly | 🙄 not impressed | 😇 innocent | 🤐 can't tell
body | 👂 ear | 👁️ eye | 🦶 foot | 👄 mouth | 🧠 brain | 🦷 tooth
gestures | 🤝 deal | 👋 goodbye | 👏 applause | 👉 pointing | 🤞 fingers crossed | 💪 super strength
bonds | ❤️ love | 💔 broken heart | 💌 love letter | 🕊️ peace | 🤗 big hug | 🎗️ promise
wants | 🤑 greedy | 😋 hungry | 🥱 bored | 🤓 know-it-all | 😬 nervous | 🙈 can't look
```

## Appendix B: Cards

120 Moments in 5 groups and 60 Endings in 5 groups. Convert to `content/cards.json`.

### Moments: funny

```text
Everyone starts laughing at the worst possible time.
Someone gets completely stuck.
A disguise fools absolutely nobody.
Something very important gets eaten.
Someone has to dance to get out of trouble.
Two people get mistaken for each other.
Someone falls asleep at exactly the wrong moment.
Someone loses their pants.
An animal is put in charge.
Someone says the wrong name in front of everybody.
A terrible smell changes everything.
Someone tells a lie that gets bigger and bigger.
Everybody has to pretend to be statues.
Someone wins a contest they didn't know they entered.
Something gets glued to something it shouldn't.
Someone gives a speech that goes horribly wrong.
A very small problem becomes a gigantic mess.
Someone uses food in a way nobody expected.
Someone gets the giggles while hiding.
Everyone ends up wearing the wrong clothes.
Someone argues with an object.
A brilliant plan fails immediately.
Someone is chased by something ridiculous.
Someone burps, and it matters.
```

### Moments: heart

```text
Someone gives away their favorite thing.
Two enemies have to work together.
Someone finally says sorry.
Someone tells a secret they've kept for years.
Someone makes an unlikely friend.
Someone does something brave while feeling scared.
Someone is forgiven.
Someone misses home.
Someone shares the last one.
Someone stands up for somebody smaller.
Someone finds out they weren't alone after all.
Someone keeps a very difficult promise.
Someone has to say goodbye.
Someone is thanked for something nobody noticed.
Someone chooses a friend over a prize.
Someone admits they don't know what to do.
Someone hears exactly what they needed to hear.
Two people who stopped talking start again.
Someone gets a second chance.
Someone teaches a grown-up something important.
Someone is proud of somebody else.
Someone waits a very long time for a friend.
Someone lets something go free.
Someone comes back when nobody expected them to.
```

### Moments: danger

```text
Someone has to hide in a very small space.
The lights go out.
The only way out disappears.
Someone walks straight into a trap.
Something starts sinking.
Someone is captured.
Everyone has to run.
Something begins to count down.
Someone has to cross something very high up.
The ground starts to shake.
Someone wakes up something enormous.
Someone presses the button they were told not to press.
Everybody has to be perfectly silent.
Someone gets lost.
Something is following them.
Someone lets go of the rope.
The bad guys arrive early.
Someone must choose between two scary doors.
Something breaks that cannot be fixed.
The helper needs help.
Someone jumps without knowing what's below.
Something small starts growing and won't stop.
The storm arrives.
Someone is left behind.
```

### Moments: discovery

```text
Someone finds a door that wasn't there before.
The map turns out to be wrong.
Someone finds out who has been helping them.
Someone finds a message meant for them.
Someone was wrong about the monster.
Something ordinary turns out to be magical.
Someone discovers they have a hidden talent.
Someone finds what they were looking for, but it's tiny.
The villain has a good reason.
Someone recognizes a face in an old picture.
Someone overhears a secret plan.
Someone finds a room full of the same thing.
Someone figures out the riddle.
An old story turns out to be true.
Someone discovers they've been here before.
Someone learns what the noise was.
Someone finds something buried.
The treasure isn't what anybody expected.
Someone finds out they're related.
Someone realizes they had it the whole time.
Someone notices the one thing that's different.
Someone finds another way in.
Someone learns the real rules.
Someone turns out to be pretending.
```

### Moments: strange

```text
Time stops for everyone except one person.
Someone switches bodies with somebody else.
An object starts to talk.
Someone shrinks.
Someone meets themselves.
Everything turns upside down.
Someone can suddenly understand animals.
It rains something that isn't rain.
Someone turns invisible.
The same day happens again.
Someone's shadow does something on its own.
Someone forgets something very important.
Someone's drawing comes to life.
Everything someone says comes true.
Someone gets a phone call from the future.
A whole building gets up and moves.
Someone floats away.
Everyone wakes up somewhere else.
All the color disappears.
Someone's wish comes true in the wrong way.
Something inside is bigger than the outside.
Someone swaps voices with an animal.
The moon does something it has never done before.
Nobody can remember how they got here.
```

### Endings: funny

```text
...and nobody ever ate soup again.
...and that is why you should always knock first.
...and the goat was never invited back.
...and everybody agreed to blame the dog.
...and they still haven't found the other sock.
...and it turned out they'd been holding the map upside down.
...and the whole town still smells like cheese.
...and they were very, very late for dinner.
...and that's how the smallest one became the boss.
...and everyone took a very long bath.
...and nobody believed a single word of it.
...and it was still only Tuesday.
```

### Endings: heartwarming

```text
...and there was always room for one more at the table.
...and the two old enemies became neighbors.
...and nobody in that place was ever lonely again.
...and they finally made it home.
...and they kept that promise forever.
...and the empty chair wasn't empty anymore.
...and the monster got its very first hug.
...and they gave the treasure away.
...and they never forgot who helped them.
...and everybody finally knew their name.
...and they were braver than they'd ever thought.
...and it turned out home was the people.
```

### Endings: grand

```text
...and they built a statue that you can still visit today.
...and that day became a holiday.
...and the smallest one saved everybody.
...and the whole world stopped to cheer.
...and the light came back on.
...and the kingdom had a new ruler, chosen by everyone.
...and the curse was finally broken.
...and people still sing about it.
...and the sea gave everything back.
...and they flew.
...and the door closed for good, just in time.
...and a new star appeared in the sky that night.
```

### Endings: twisty

```text
...and it had all been a test.
...and the hero had been the villain all along.
...and the knock came again.
...and the egg began to crack.
...and that's when they noticed there were two of them.
...and the storyteller was the one who did it.
...and the whole thing had taken only one second.
...and the key still hasn't been found.
...and none of the grown-ups ever found out.
...and the real treasure was still in the first room.
...and it was all happening inside a snow globe.
...and now it's your turn to guard the secret.
```

### Endings: quiet

```text
...and they watched the sun come up together.
...and at last, everyone slept.
...and it finally started to snow.
...and the house was quiet again.
...and if you listen carefully, you can still hear it.
...and they left the window open, just in case.
...and the last candle went out.
...and nobody said anything, because nobody needed to.
...and they planted a tree in that very spot.
...and the little boat drifted home.
...and one day, they told their own kids this story.
...and the footprints led back to where it all began.
```
