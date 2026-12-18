# NCTB SmartGuide

[![CI](https://github.com/SoumenPaulChinna/smartguide/actions/workflows/ci.yml/badge.svg)](https://github.com/SoumenPaulChinna/smartguide/actions/workflows/ci.yml)

**An AI-powered English teaching assistant for NCTB Class 6–10 textbooks.**
Students tap any sentence in their English book and get the Bangla translation, word meanings, the grammar rule and an example. They can also scan a printed page, take auto-generated quizzes, listen to lines read aloud, and track their progress with levels and badges.

CSE 327 Software Engineering · North South University · Group 16, Section 08
Soumen Paul Chinna (2323138642) · Sanjid Ahmed Durjoy (2311480042)

---

## Features

| Feature | What it does | Needs OpenAI key |
| --- | --- | --- |
| Accounts | Register with class and avatar, log in, log out (JWT, bcrypt) | No |
| Sign in with Google | Federated identity: log in with a Gmail / Google account ([setup](docs/GOOGLE-SIGN-IN.md)) | No |
| Dashboard | Greeting, level and XP, stats, badges, word of the day, sentence search | No |
| Digital reader | Chapters of the student's class, tappable sentences | No |
| Line explainer | Bangla translation, word meanings, grammar, example (cached per sentence) | Yes |
| Quiz maker | 5-question quiz from a chapter, graded on the server | Yes |
| Picture scanner | Photo → text with Tesseract OCR, then explain any sentence | Only to explain |
| Progress tracker | Scores, weak grammar topics, streak, daily goal | No |
| Voice assistant | Read aloud in English and Bangla, simple voice commands (browser speech) | No |
| Book import | Load an NCTB PDF into chapters and sentences | No |

## Tech stack

React 18 + TypeScript + Vite · Node.js 20+ + Express + TypeScript · MongoDB (Mongoose) · OpenAI API (gpt-4o-mini) · Tesseract.js + sharp · Web Speech API · Zod validation · Google Identity Services · Node test runner, Vitest, React Testing Library, Playwright · GitHub Actions CI

## Quick start

**Requirements:** Node.js 20 or newer (LTS), a MongoDB database (free Atlas cluster or local), and optionally an OpenAI API key.

```bash
npm run setup                     # installs root, server and client packages
cp server/.env.example server/.env   # Windows: copy server\.env.example server\.env
# edit server/.env: MONGO_URI, JWT_SECRET (16+ characters), OPENAI_API_KEY
npm run doctor                    # checks Node, settings, port, DNS, network and database
npm run seed                      # optional: sample chapters for Class 6 and 7
npm run dev                       # starts the API (port 5050) and the website (port 5173)
```

Open **http://localhost:5173**.

> **On a Mac?** The API uses port **5050** because macOS AirPlay Receiver takes port 5000. If the database "is not responding", run `npm run doctor` first. See [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md#macos).

## Database setup (MongoDB Atlas)

1. Create a free **M0** cluster at mongodb.com/atlas.
2. **Database Access** → add a user. Use a password with letters and numbers only. Role: *Read and write to any database*.
3. **Network Access** → *Add Current IP Address*. Every teammate's IP must be added (or `0.0.0.0/0` for class use).
4. **Connect → Drivers** → copy the `mongodb+srv://…` string into `MONGO_URI`. Put the lowercase database name after `.net/`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/smartguide?retryWrites=true&w=majority`

Collections are created automatically. Prefer a local database? Use `mongodb://127.0.0.1:27017/smartguide`.

## Scripts (run from the project root)

| Command | Purpose |
| --- | --- |
| `npm run setup` | Install all packages |
| `npm run dev` | Start API and website together |
| `npm run doctor` | Diagnose setup and database problems |
| `npm run seed` | Load sample chapters |
| `npm test` | Run the server and client tests |
| `npm run test:e2e` | Browser (end-to-end) tests |
| `npm run test:coverage` | Tests with coverage reports |
| `npm run typecheck` | Type-check server and client |
| `npm run build` | Production build of both |

Server-only: `npm run import-books -- --dry` (in `server/`) previews a PDF import; see `server/books/README.md`.

## Project structure

```
smartguide/
├── client/                 React website
│   └── src/
│       ├── components/     shared UI: mascot, avatars, status banner, error page
│       └── features/<name>/  one folder per feature (pages, styles, routes.tsx)
├── server/                 Express API
│   ├── src/
│   │   ├── app.ts          middleware, health check, error handling
│   │   ├── index.ts        start-up, shutdown
│   │   ├── config.ts env.ts  validated settings
│   │   ├── db.ts dbErrors.ts  connection with retry and plain-English errors
│   │   ├── models/         Mongoose models
│   │   ├── routes/         one file per feature, loaded automatically
│   │   └── scripts/doctor.ts
│   └── test/               unit and API tests
├── docs/                   API, architecture, troubleshooting
└── .github/workflows/ci.yml
```

Each feature has its own files on both sides, so team members rarely edit the same file. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

- [API reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Software testing](docs/TESTING.md): strategy, test cases, results
- [Sign in with Google](docs/GOOGLE-SIGN-IN.md)
- [Contributing](CONTRIBUTING.md)

## License

MIT. NCTB textbook content belongs to the National Curriculum and Textbook Board and is used here for educational purposes only.
