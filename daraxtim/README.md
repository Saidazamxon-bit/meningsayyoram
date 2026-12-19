# Mening Daraxtim

React 19 + Vite + three.js experience: answer 10 questions about someone close and grow them a personal 3D fruit tree. Every answer ripens one fruit (olma, anor, o‘rik, gilos, shaftoli, nok, behi, anjir, uzum, xurmo) with the answer shown next to it.

- `src/three/TreeEngine.js` — procedural low-poly tree on a floating island, 3D fruits, particles per style (petals, snow, leaves, sparkles, fireflies); `TreeView.jsx` is the React wrapper, `thumbnails.js` renders stills.
- `src/data/fruits.js` — fruits; `src/data/systems.js` — tree styles (Bahor bog‘i free; Sakura, Qishki archa, Oltin kuz, Sehrli oltin, Tungi bog‘ premium).
- Uzbek and Russian UI (`src/i18n.jsx`), share sheet with 9:16 story and 4:5 post images (`src/services/shareService.js`).

## Development

`npm install`, then `npm run dev`. `npm run build` for production.

Deployed on Vercel as a separate project with root directory `daraxtim`.

## Premium (Telegram Stars)

Same backend contract as Mening Sayyoram: `GET /entitlements` → `{ "systems": ["sakura"] }` and `POST /payments/telegram-stars/invoice` with `{ "systemId": "sakura" }`. Premium styles unlock only after the server confirms the payment.
