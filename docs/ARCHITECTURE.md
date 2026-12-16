# Architecture

```
Browser (React)  ──HTTP/JSON──▶  Express API  ──▶  MongoDB
   │  Web Speech API                │
   │  (read aloud, voice commands)  ├──▶ OpenAI API (explanations, quizzes)
                                     └──▶ sharp + Tesseract (OCR, in-process)
```

## Key decisions

| Decision | Reason |
| --- | --- |
| Feature folders on client and server; routes auto-loaded | Two developers can work in parallel without merge conflicts |
| Explanations cached by a hash of the sentence | Each sentence costs one AI call for all students; repeats are instant |
| Quiz answers stored on the server, sent only after submit | Students cannot read the answers from the browser |
| Settings validated with Zod at start-up | A wrong `.env` gives one clear message instead of a crash later |
| Server starts even if the database is down, retries, and reports via `/api/health` | Problems are visible in the website, not only in a terminal |
| `bufferCommands: false` | Requests fail fast with `DB_UNAVAILABLE` instead of hanging |
| IPv4 preferred, port 5050, optional `DNS_SERVERS` | Avoids the common macOS failures (IPv6 localhost, AirPlay on 5000, SRV DNS) |
| Voice uses the browser's speech tools | Free, no server load, no audio stored by SmartGuide |
| Gamification (XP, levels, badges) computed from activity | No extra writes; rules live in one file (`client/src/components/gamify.ts`) |

## Data model

`users`, `chapters`, `explanations` (cache), `explainedlines`, `quizzes`, `attempts`, `scanresults`, `finishedchapters`, `studydays`. See the class diagram in the UML report.
