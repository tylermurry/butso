# Story Dice

[Play Story Dice](https://tylermurry.github.io/story-dice/) with 2–6 people sharing a screen. Take turns telling one story out loud.

1. Tap Roll, flick the tray, shake a supported device or press Space. Pick one or more of the five pictures and begin with “Once there was…”
2. Tap Done to pass. Each new player rolls five fresh pictures and a word. AND builds on the story. BUT introduces a twist.
3. Tap Ideas for a suggestion based on your pictures. Select two or more to start with a combination. Another cycles through the suggestions.
4. Choose End story from the menu whenever you like. Retell it from the pictures before leaving.

The timer starts after the dice settle and pauses for Ideas and menus. Choose 15, 30, 45, 60, 90 or 120 seconds, or play untimed. At zero you can still finish your sentence and tap Done.

Only settings persist. Reloading loses the current story. After the first full online load, you can play offline.

## Development

Use Node 24. Run `npm ci` and `npm run dev`. Each row in the ten WebP sheets in public/faces*.webp belongs to one die. The labels in src/content/dice.json match the story hooks in src/content/hooks.json. The game combines those hooks with prompts in src/ideas.ts locally.

Run `npm test` for rules and content checks. Run `npm run build`, `npx playwright install chromium` and `npm run e2e` for production browser tests. The GitHub Pages workflow tests, builds and publishes pushes to main.

## Credits

- Wooden dice recordings by [Wuzzy](https://opengameart.org/content/wooden-dice-on-wodden-table-roll) and card effects by [Kenney](https://opengameart.org/content/boardgame-pack), CC0. Trimmed and converted to MP3.
- Lilita One and Nunito via Fontsource, SIL Open Font License. See licenses in public.
- Dice illustrations, backgrounds created with OpenAI image generation. Link and finale effects created with Sound.
