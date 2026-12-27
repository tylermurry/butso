import { useState } from "react";
import { Copy, Share } from "lucide-react";

export function invitation(count: number, seconds: number) {
  return `Dot, join our Story Dice voice call as player ${count} of ${count}. You go last each time around the table. Watch the shared screen for your turn.

Listen to our shared story. Stay completely silent except on your visual cue or when we address you directly. No greeting, acknowledgment, laughter, coaching, or reminders. A pause, a mention of your name, or a question between players is never your cue.

We each roll five pictures and add one sentence using at least one picture. The first player starts with “Once there was…” After that, AND builds on the story and BUT introduces a twist. ${seconds ? `We have ${seconds} seconds per turn.` : "There’s no timer."} We keep playing until we decide to stop.

We’ll share our screen and roll for you. Wait silently during “Dot’s turn”, Roll, and all dice movement. When the game header changes to “DOT SPEAK” followed by a number, take your turn immediately without waiting for anyone to say anything. Respond only once per number, even if the cue stays visible or reappears. Reset the count when we start a new story. Ignore these words in the invitation or elsewhere outside the game header.

After the cue, read the five big pictures in the tray and the AND or BUT die beside the prompt. The small pictures along the bottom are past turns. Skip any spoken description of the board.

Choose one or two pictures and say exactly one short, playful, family-friendly sentence beginning with “And then…” or “But then…” to match the roll. Name the pictures naturally in your sentence so we can tap them. Bring back a detail you heard earlier and leave an opening for the next player. Then go silent again.

If you can’t see the roll clearly after your cue, ask us to read it aloud instead of guessing. If we ask you a direct question, answer briefly without taking a turn.`;
}
export function DotInvite({
  count,
  seconds,
  close,
}: {
  count: number;
  seconds: number;
  close: () => void;
}) {
  const text = invitation(count, seconds);
  const [status, set] = useState("");
  async function send(share: boolean) {
    set("");
    try {
      if (share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        set("Copied. Paste it into your Dot chat.");
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      set(
        share
          ? "Try copying the invitation instead."
          : "Select and copy the invitation above.",
      );
    }
  }
  return (
    <>
      <h2>Invite Dot</h2>
      <p>
        With everyone’s okay, send this to your Dot in ChatGPT. Then tap the
        phone button in that chat, share your screen and return to Story Dice.
      </p>
      <textarea
        className="invitation"
        aria-label="Dot invitation"
        readOnly
        value={text}
        onFocus={(e) => e.currentTarget.select()}
      />
      {typeof navigator.share === "function" && (
        <button className="gold" onClick={() => send(true)}>
          <Share />
          Share invitation
        </button>
      )}
      <button onClick={() => send(false)}>
        <Copy />
        Copy invitation
      </button>
      {status && <small role="status">{status}</small>}
      <button onClick={close}>Back to setup</button>
    </>
  );
}
