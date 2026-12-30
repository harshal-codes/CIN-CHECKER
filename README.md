# CIN and LLPIN checker

Paste a list of Indian CINs and LLPINs and see what each one means.

Live page: (add public deployment URL)

## Run locally

```sh
npm start
```

Open `http://localhost:4173`.

## Test

```sh
npm test
```

## Files
- `parser.js`: parsing rules
- `index.html`, `style.css`, `app.js`: the page
- `parser.test.js`: tests (`node --test parser.test.js`)
- `ai-chats/`: unedited AI conversations

## Limits
- "Valid" means correctly formed, not that the company exists.
- State and company type codes come mostly from third-party sources.
- An unknown state code gives a warning, because the list may be incomplete.
- An LLPIN does not encode state, year or listing status.

Built with AI assistance as a take-home project. Not a FileSure product.
