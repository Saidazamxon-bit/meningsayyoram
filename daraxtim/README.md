# Mening Daraxtim

React 19 + Vite + three.js experience: answer 10 questions about someone close and grow them a personal 3D fruit tree. Every answer ripens one fruit (olma, anor, o‘rik, gilos, shaftoli, nok, behi, anjir, uzum, xurmo) with the answer shown next to it.

- `src/three/TreeEngine.js` — procedural tree on an open meadow that fades into the sky, flowers and shrubs that grow up out of the grass, 3D fruits (no floating name tags; tap a fruit on the result screen to see its answer), particles per style (petals, snow, leaves, sparkles, fireflies); `TreeView.jsx` is the React wrapper, `thumbnails.js` renders stills.
- `src/components/Snowfall.jsx` — light snowfall over the whole site.
- `src/data/fruits.js` — fruits; `src/data/systems.js` — tree styles (Bahor bog‘i free; the others open by inviting friends: Sakura 1, Oltin kuz 3, Qishki archa 5, Tungi bog‘ 7, Sehrli oltin 10).
- Uzbek and Russian UI (`src/i18n.jsx`), share sheet with 9:16 story and 4:5 post images (`src/services/shareService.js`).

## Development

`npm install`, then `npm run dev`. `npm run build` for production.

Deployed on Vercel as a separate project with root directory `daraxtim`.

## Styles unlocked by invites

Every user has an id (`tg<telegram id>` inside the Mini App, otherwise a random id stored on the device) and an invite link: `https://<site>/?ref=<id>`, or `<VITE_TELEGRAM_APP_URL>?startapp=ref_<id>` inside Telegram. Each new person who opens the app through that link counts once, and a style opens when the count reaches its `invites` number.

Backend contract (`VITE_API_BASE_URL`, default `/api`):

- `POST /referrals` with `{ "referrer": "<id>", "visitor": "<id>" }` — record a visit. The server should count each visitor only once (for one referrer) and, inside Telegram, take the visitor's id from the validated `Authorization: tma <initData>` header rather than trusting the body.
- `GET /referrals/<id>` → `{ "count": 3 }`.

`npm run dev` includes an in-memory stand-in for these endpoints (`vite.config.js`), so invites can be tried locally by opening `http://localhost:5173/?ref=<id>` in a second browser profile.

## Server and Telegram bot (`server/`)

`server/app.js` is a dependency-free Node 18+ server for shared hosting (cPanel "Setup Node.js App"): it serves the built app from `server/public`, implements the referral API above (stored in `server/data/db.json`, Telegram visitors verified from `initData`), and runs the Telegram bot through a webhook:

- `/start` (and `/start ref_<id>` from invite links) — welcome message with a Mini App button; invites through the bot are counted too.
- `/panel` — admin panel for the ids in `ADMIN_IDS`: statistics, top inviters, broadcast to all bot users.

Configure with `server/.env` (see `server/.env.example`: `BOT_TOKEN`, `ADMIN_IDS`, optional `PUBLIC_URL`; without it the webhook is set from the first web request). `npm run build:server` builds the app into `server/public`; upload `app.js`, `package.json`, `.env` and `public/` to the host, with `app.js` as the startup file. Works from a sub-folder (`base: './'`, relative API calls).

## PHP hosting (`php-api/`)

For shared PHP hosting (ISPmanager / LiteSpeed), where the domain also serves other sites, the app is deployed as a sub-folder: the static build plus `php-api/` copied to `<folder>/api/` (`index.php`, `.htaccess`, `data/.htaccess`, and a `config.php` made from `config.example.php`). It offers the same referral API and bot as `server/app.js`. After uploading, open `<folder>/api/setup?key=<secret>` once to register the webhook, commands and menu button; the secret is the first 32 hex chars of `sha256("hook:" + BOT_TOKEN)`.

The `/start` message (banner `public/start.jpg`, text and coloured buttons) is set in `php-api/start.php` and can be changed by admins from `/panel`: send a new picture with caption or text (formatting and premium emoji are kept, `{name}` becomes the user's name), or send buttons as `text | app/invite/stats/https://… | yashil/qizil/ko‘k/kulrang` lines, where a premium emoji at the start of a line becomes the button icon. If Telegram rejects colours or premium emoji, the bot resends without them.

Live: https://6b0d6eccaf321.clouduz.ru/meningdaraxtim/ with @MeningDaraxtimBot.
