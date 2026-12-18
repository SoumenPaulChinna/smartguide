# API reference

Base path `/api`. Requests and responses are JSON. All routes except `auth/*` and `health` need the header `Authorization: Bearer <token>`.

Errors always look like `{ "error": "message for the user", "code": "MACHINE_CODE" }`.

| Code | HTTP | Meaning |
| --- | --- | --- |
| `VALIDATION` | 400 | Input failed validation; `error` names the first problem |
| `REQUEST_ERROR` | 4xx | Not found, already registered, wrong password, etc. |
| `DB_UNAVAILABLE` | 503 | Database not connected; see `/api/health` |
| `SERVER_ERROR` | 500 | Unexpected; logged on the server |

## Endpoints

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/health` | – | `{ ok, uptime, database: { state, error } }` (503 when the database is down) |
| POST | `/auth/register` | `{ name, email, password, classLevel 6–10, avatar? }` | `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |
| GET | `/auth/google/config` | – | `{ enabled, clientId }` (Google button shown only when enabled) |
| POST | `/auth/google` | `{ credential, classLevel?, avatar? }` | `{ token, user }`, or `{ needsClass: true, name, email }` for a new student (send again with `classLevel`). See [GOOGLE-SIGN-IN.md](GOOGLE-SIGN-IN.md) |
| GET | `/me` | – | `user` |
| POST | `/me/avatar` | `{ avatar }` | `user` |
| GET | `/chapters` | – | chapters of the student's class with `lineCount` |
| GET | `/chapters/search?q=` | – | up to 12 `{ chapterId, chapterTitle, line, text }` |
| GET | `/chapters/:id` | – | chapter with `sentences[]` |
| POST | `/explain` | `{ sentence, chapterId? }` | `{ bangla, words[{en,bn}], grammar, example }` |
| POST | `/quizzes/generate` | `{ chapterId, count? 3–10 }` | `{ quizId, title, questions[{question, options, topic}] }` |
| POST | `/quizzes/:id/submit` | `{ answers: number[] }` | `{ score, total, results[] }` |
| GET | `/quizzes/attempts` | – | last 10 attempts |
| POST | `/scan` | multipart `image` (JPG/PNG/WebP, ≤ 8 MB) | `{ text, confidence }` |
| POST | `/progress/finish` | `{ chapterId }` | `{ ok }` |
| POST | `/progress/ping` | `{ seconds 1–60 }` | `{ ok }` |
| GET | `/progress/summary` | – | counts, streak, topics, recent quizzes, last chapter |

`user` is always `{ id, name, email, classLevel, avatar }`. The password hash is never returned.
AI and scan routes are limited to 20 requests per minute per client.
