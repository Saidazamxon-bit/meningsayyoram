# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

# Mening Sayyoram

React 19 + Vite interactive experience for creating a personal world from answers about someone close. Six categories and their 60 questions / 240 answer choices remain in `src/data.js`.

## Development

Run `npm install`, then `npm run dev`. Use `npm run build` for a production build and `npm run preview` to serve it locally.

## Premium and Telegram Stars backend contract

The frontend deliberately does not grant paid access from localStorage or from Telegram's client callback. Premium entitlements are read from the authenticated backend using Telegram `initData` in the `Authorization: tma <initData>` header. Configure `VITE_API_BASE_URL` when the API is hosted separately; the default is `/api`.

- `GET /entitlements` → `{ "systems": ["galaxy", "ocean"] }`. Validate Telegram initData signature and auth date on the server before returning entitlements.
- `POST /payments/telegram-stars/invoice` with `{ "systemId": "galaxy" }` → `{ "invoiceLink": "..." }`. Authenticate the user, validate the system and server-side price, return an already-owned entitlement without charging again, and create the Stars invoice.
- Handle Telegram `pre_checkout_query` and `successful_payment` server-side. Validate payload, currency (`XTR`), amount, user, and charge id; process each Telegram charge idempotently; persist the entitlement only after verified successful payment. Never accept price or entitlement claims from the client.
- The frontend checks `GET /entitlements` after Telegram reports a paid invoice and unlocks only when the server returns the system. Canceled, failed, unavailable, or unverified payments stay locked.

Without that backend and Telegram bot payment handlers, premium worlds remain preview-only; there is no simulated successful purchase.
