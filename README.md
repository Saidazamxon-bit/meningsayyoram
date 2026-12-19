# Mening Sayyoram

React 19 + Vite + three.js experience for creating a personal 3D world from answers about someone close. Six categories and their 60 questions / 240 answer choices live in `src/data.js`.

- `src/three/` — real-time 3D engine: procedural, seam-free planet textures (`textures.js`), the Solar System and premium worlds (`SpaceEngine.js`), React wrapper (`SpaceView.jsx`) and still thumbnails for the world picker.
- Each answer reveals a planet (8 planets, then the asteroid belt and the Moon); on the result screen planets can be tapped, rotated and zoomed.
- `src/services/sound.js` — synthesized sound effects and Telegram haptics.

## Development

Run `npm install`, then `npm run dev`. Use `npm run build` for a production build and `npm run preview` to serve it locally.

## Premium and Telegram Stars backend contract

The frontend deliberately does not grant paid access from localStorage or from Telegram's client callback. Premium entitlements are read from the authenticated backend using Telegram `initData` in the `Authorization: tma <initData>` header. Configure `VITE_API_BASE_URL` when the API is hosted separately; the default is `/api`.

- `GET /entitlements` → `{ "systems": ["galaxy", "ocean"] }`. Validate Telegram initData signature and auth date on the server before returning entitlements.
- `POST /payments/telegram-stars/invoice` with `{ "systemId": "galaxy" }` → `{ "invoiceLink": "..." }`. Authenticate the user, validate the system and server-side price, return an already-owned entitlement without charging again, and create the Stars invoice.
- Handle Telegram `pre_checkout_query` and `successful_payment` server-side. Validate payload, currency (`XTR`), amount, user, and charge id; process each Telegram charge idempotently; persist the entitlement only after verified successful payment. Never accept price or entitlement claims from the client.
- The frontend checks `GET /entitlements` after Telegram reports a paid invoice and unlocks only when the server returns the system. Canceled, failed, unavailable, or unverified payments stay locked.

Without that backend and Telegram bot payment handlers, premium worlds remain preview-only; there is no simulated successful purchase.
