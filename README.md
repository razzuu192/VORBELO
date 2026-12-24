# Vorbelo

Learn without limits. A free language-learning web app: 15 interface languages, 15 languages to learn, no subscriptions and no locked lessons.

**Status: in development, not publicly launched.** The lessons cover beginner level and have not yet been reviewed by native speakers. The legal texts are drafts.

## What it does

- Short lessons with pictures, dialogues and exercises, and a review of the words you find hard.
- Works without an account. Progress stays in the browser unless you choose to sync it.
- Reads phrases aloud with the voices of your device, in a voice you choose.
- An optional AI teacher and optional pronunciation scoring, both off until a provider is configured.
- Built for keyboard use, screen readers, reduced motion and right-to-left scripts.

## Run it locally

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. No keys and no database are needed: an embedded PostgreSQL is stored in `.data`. The first database request takes a few seconds.

Features that need an outside service (AI, pronunciation scoring, e-mail, donations) say clearly that they are not connected. To turn them on, copy `.env.example` to `.env.local` and fill in the values. Never commit that file.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | development |
| `npm run build`, `npm start` | production; needs `DATABASE_URL`, `RATE_LIMIT_SECRET` and an https `APP_URL` |
| `npm run check` | types, lint, unit tests |
| `npm run test:e2e` | tests in Chrome, after `npm run build`; needs Google Chrome |
| `npm run db:migrate` | applies migrations to `DATABASE_URL` |
| `npm run licenses` | regenerates the list of third-party licences |

The tests use simulated outside services. They send nothing to real companies, and do not prove that a real key works.

## Documentation (in Romanian)

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Costs](docs/COSTS.md)

## Contributing

Corrections from native speakers are especially welcome. Phrases are in `src/core/content/phrases`, interface texts in `messages`. Please run `npm run check` before opening a pull request.

## Licence

[MIT](LICENSE). Third-party software and fonts keep their own licences, listed in [licenses.txt](public/licenses.txt).
