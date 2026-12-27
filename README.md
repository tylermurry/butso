# Butso

[Play Butso](https://tylermurry.github.io/butso/) with 2–6 people around one screen. Roll the pictures, make up a story out loud and use SO or BUT to connect each turn. Work two Moments and an Ending into the story, then retell it from the pictures.

Drag and release, shake a supported device, press Space or tap Roll. Use arrows and Enter to pick, and Escape to close a menu. The game and saved stories stay on this browser. Install from the browser after the first online load to play offline.

## Development

Use Node 24. Run `npm ci` and `npm run dev`. Content lives in `src/content`. Each of the ten WebP sheets in `public/faces*.webp` contains six rows of six paintings. Each row belongs to one die. Keep face IDs stable for saved stories.

Run `npm test` for rules and content checks. Run `npm run build`, `npx playwright install chromium` and `npm run e2e` for production browser tests. The GitHub Pages workflow tests, builds and publishes pushes to main. Pages uses the GitHub Actions source.

## Credits

- Wooden dice recordings by [Wuzzy](https://opengameart.org/content/wooden-dice-on-wodden-table-roll) and card effects by [Kenney](https://opengameart.org/content/boardgame-pack), CC0. Trimmed and converted to MP3.
- Lilita One and Nunito via Fontsource, SIL Open Font License. See licenses in public.
- Dice illustrations, backgrounds and logo created with OpenAI image generation. Link and finale effects created with Sound.
