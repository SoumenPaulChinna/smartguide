# Software testing

How NCTB SmartGuide is tested, what is tested, and how to run the tests.
Every push and pull request runs all tests automatically on GitHub Actions
(**Actions** tab → *CI*), and the coverage and browser reports are saved there.

## 1. Test strategy (the testing pyramid)

| Level | What it checks | Tool | Where | Count |
| --- | --- | --- | --- | --- |
| **Unit** | One function on its own: no server, no database | Node test runner (`node:test`), Vitest | `server/test/units.test.ts`, `env`, `dbErrors`, `bookParser`; `client/src/**/*.test.ts` | 21 server + 27 client |
| **Integration (API)** | Real HTTP requests to the real Express app with a real MongoDB | `node:test` + `mongodb-memory-server` | `server/test/*.api.test.ts`, `api.test.ts` | 79 |
| **Component (UI)** | React pages in a simulated browser (jsdom); the server is faked | Vitest + React Testing Library | `client/src/features/{login,quiz,voice}/*.test.tsx` | 19 |
| **End-to-end (system)** | A real Chrome uses the whole app: website + API + database | Playwright | `e2e/student-journey.spec.ts`, `e2e/study-tools.spec.ts` | 10 |

Many small, fast tests at the bottom; a few slow, realistic ones at the top.

### Techniques used

- **Black-box testing**: tests use the API and the pages the way a student would, and check only what comes out.
- **Equivalence partitioning and boundary values**: class 5 / 6 / 10 / 11, password of 5 / 6 characters, sentence of 2 / 3 / 400 / 401 characters,
  XP of 49 / 50 at a level boundary, quiz length 2 / 3 / 10 / 11, study ping of 0 / 1 / 60 / 61 seconds, photo just over 8 MB.
- **Negative testing**: wrong password, forged tokens, expired tokens, unverified Google email, bad ids, regex characters in search.
- **Security testing**: passwords stored as bcrypt hashes, hashes never sent to the browser, the login error does not reveal
  which emails exist, search cannot be used for regex injection, a token signed with another secret is refused.
- **Test doubles (mocks / fakes)**: Google is replaced by a fake verifier (`setGoogleVerifier`), OpenAI by a small local fake server
  (`server/test/helpers/fakeOpenAI.ts`), the browser's speech by fake `speechSynthesis` and speech recognition
  (`client/src/test/fakeSpeech.ts`), and the network by a fake `fetch`. Tests run offline, cost nothing and give the same result every time.
- **Known-answer testing**: the scanner tests draw a page with known text, then check that OCR reads that exact text.
- **Date-based testing**: streak tests store study days relative to today (Bangladesh time), so they pass on any day.
- **Test isolation**: every test file gets its own throw-away database, which is emptied before each test.

## 2. How to run

From the project root:

| Command | Runs |
| --- | --- |
| `npm test` | Server and client tests (unit, integration, component) |
| `npm run test:server` | Server tests only |
| `npm run test:client` | Client tests only |
| `npm run test:e2e` | Browser tests (needs MongoDB running on `127.0.0.1:27017` and Google Chrome) |
| `npm run test:coverage` | Server and client tests with coverage reports (`server/coverage/`, `client/coverage/`) |
| `npm run test:all` | Everything |

In `server/`: `npm run test:unit` and `npm run test:api` run one level at a time.
In `client/`: `npm run test:watch` re-runs tests as you edit.

The server tests start an in-memory MongoDB by themselves (downloaded once, about 70 MB).
To use a running MongoDB instead, set `TEST_MONGO_URI=mongodb://127.0.0.1:27017`.
The browser tests use their own ports (5151, 5174) and their own database (`smartguide-e2e`), so they do not disturb `npm run dev`.

## 3. Test cases

Status is the result of the last run: ✅ pass.

### 3.1 Accounts (integration, `server/test/auth.api.test.ts`)

| ID | Test case | Input | Expected result | Status |
| --- | --- | --- | --- | --- |
| TC-AUTH-01 | Register a new student | valid name, email, password, class 6 | 201, token and user (5 public fields only) | ✅ |
| TC-AUTH-02 | Password is hashed | register, then read the database | `passwordHash` starts with `$2`, not the password | ✅ |
| TC-AUTH-03 | Email normalised | `  Rahim@Example.COM ` | saved as `rahim@example.com` | ✅ |
| TC-AUTH-04 | Duplicate email | same email twice | 409 "already registered" | ✅ |
| TC-AUTH-05 | Invalid input (6 cases) | bad email; 5-char password; class 5; class 11; 1-letter name; unknown avatar | 400 `VALIDATION` with a clear message | ✅ |
| TC-AUTH-06 | Log in | right email (any case) and password | 200, token | ✅ |
| TC-AUTH-07 | Wrong password vs unknown email | both | 401, the same message for both | ✅ |
| TC-AUTH-08 | Profile without token | `GET /me` | 401 | ✅ |
| TC-AUTH-09 | Profile with forged token | `abc.def.ghi` | 401 | ✅ |
| TC-AUTH-10 | Profile with token | `GET /me` | 200, no `passwordHash` | ✅ |
| TC-AUTH-11 | Change avatar | `panda`, then `dragon` | 200, then 400 | ✅ |

### 3.2 Sign in with Google (integration, `server/test/google.api.test.ts`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-GOOG-01 | Google not set up | `{ enabled: false }` | ✅ |
| TC-GOOG-02 | New Google student, no class yet | `needsClass: true`, no account made | ✅ |
| TC-GOOG-03 | New Google student with class 8 | 201, account with `googleId`, no password | ✅ |
| TC-GOOG-04 | Same Google account again | 200, same user id | ✅ |
| TC-GOOG-05 | Google email already registered with a password | accounts linked, password still works | ✅ |
| TC-GOOG-06 | Token from Google sign-in | opens `GET /me` | ✅ |
| TC-GOOG-07 | Forged Google token | 401 | ✅ |
| TC-GOOG-08 | Unverified Google email | 401 "not verified" | ✅ |
| TC-GOOG-09 | Missing credential / class 12 | 400 | ✅ |
| TC-GOOG-10 | Password login on a Google-only account | 401 `USE_GOOGLE` | ✅ |
| TC-GOOG-11 | Real verifier with no client id | 503 naming `GOOGLE_CLIENT_ID` | ✅ |

### 3.3 Reader and explainer (integration, `server/test/reader.api.test.ts`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-READ-01 | Chapter list | only the student's class, in order, with line counts | ✅ |
| TC-READ-02 | Chapter list without login | 401 | ✅ |
| TC-READ-03 | Open a chapter | sentences returned | ✅ |
| TC-READ-04 | Unknown / malformed chapter id | 404, no crash | ✅ |
| TC-READ-05 | Search "rahim" | only class 6 results, with line number | ✅ |
| TC-READ-06 | Search with 1 letter | empty list | ✅ |
| TC-READ-07 | Search `(math)` and `.*(` | found literally, no error | ✅ |
| TC-EXPL-01 | Sentence of 2 / 401 characters | 400 | ✅ |
| TC-EXPL-02 | No OpenAI key | 503 with a clear message | ✅ |
| TC-EXPL-03 | Sentence already explained (different case and spaces) | saved answer reused, line recorded for progress | ✅ |

### 3.4 Server units and robustness (`server/test/units.test.ts`, `api.test.ts`, `env.test.ts`, `dbErrors.test.ts`, `bookParser.test.ts`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-UNIT-01 | `publicUser` | never includes `passwordHash` or `googleId` | ✅ |
| TC-UNIT-02 | `sign` | token for the user, valid 7 days | ✅ |
| TC-UNIT-03..06 | `auth` middleware: no header, other secret, expired, valid | 401, 401, 401, passes with user id | ✅ |
| TC-UNIT-07 | Settings | Google client id optional | ✅ |
| – | Database down | `/health` 503, API answers `DB_UNAVAILABLE` in under 1 s | ✅ |
| – | Security headers | `nosniff` set, `x-powered-by` hidden | ✅ |
| – | Settings validation (3) | default port 5050, bad `MONGO_URI` and short `JWT_SECRET` refused | ✅ |
| – | Database error messages (7) | each MongoDB error gets the right fix; password hidden in logs | ✅ |
| – | Book PDF parser (4) | cleans lines, splits sentences and chapters | ✅ |

### 3.5 Website (component and unit, `client/src/**/*.test.ts(x)`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-UI-01 | XP points | right points for each action | ✅ |
| TC-UI-02 | Levels (4 boundary cases) | 0 / 49 / 50 / 200 XP give the right level, title and % | ✅ |
| TC-UI-03 | Very high XP | last title | ✅ |
| TC-UI-04..06 | Badges | none at start; Sharp Mind needs 3 quizzes and 80%; streak badges at 3 and 7 days | ✅ |
| TC-UI-07..08 | Saved session | save / load / clear; broken value does not crash | ✅ |
| TC-UI-09 | API call | sends token and JSON | ✅ |
| TC-UI-10 | API error | `ApiError` with server message and code | ✅ |
| TC-UI-11 | Server unreachable | `OFFLINE` with a clear message | ✅ |
| TC-UI-12..13 | 401 handling | expired token logs out; wrong password does not | ✅ |
| TC-UI-14 | Health check | 502 from the proxy → "offline" | ✅ |
| TC-UI-15 | Login page | fields, password hidden, sign-up link | ✅ |
| TC-UI-16 | Wrong password | error shown, not logged in | ✅ |
| TC-UI-17 | Right password | session saved, dashboard opens | ✅ |
| TC-UI-18 | Already logged in | goes straight to the dashboard | ✅ |
| TC-UI-19 | Google not set up | no Google button | ✅ |
| TC-UI-20 | Google set up | button drawn with our client id | ✅ |
| TC-UI-21 | Returning Google student | logged in, dashboard opens | ✅ |
| TC-UI-22 | New Google student | class picker, then account made with that class | ✅ |
| TC-UI-23 | Google refused | error shown, not logged in | ✅ |

### 3.6 End-to-end (Playwright, `e2e/student-journey.spec.ts`, `e2e/study-tools.spec.ts`)

| ID | Scenario | Status |
| --- | --- | --- |
| E2E-01 | A visitor opening `/reader` is sent to the login page | ✅ |
| E2E-02 | Sign up → dashboard greets the student → still logged in after reload | ✅ |
| E2E-03 | The same email cannot sign up twice | ✅ |
| E2E-04 | Log in with password → log out → back on the login page | ✅ |
| E2E-05 | Wrong password shows "Wrong email or password" | ✅ |
| E2E-06 | Reader shows Class 7 chapters, opens one, sentences are shown | ✅ |
| E2E-07 | Google button hidden when Google is not set up | ✅ |
| E2E-08 | A new student's report card is empty, at Level 1 | ✅ |
| E2E-09 | Quiz maker lists Class 7 chapters; without an AI key the quiz page says so and offers "Try again" | ✅ |
| E2E-10 | Scanner: upload a photo of a page, the text is read into the box | ✅ |

### 3.7 Quiz maker (integration `server/test/quiz.api.test.ts`, component `client/src/features/quiz/QuizPage.test.tsx`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-QUIZ-01 | Make a quiz without login | 401 | ✅ |
| TC-QUIZ-02 | Make a quiz | 5 questions from the chapter text; answers and explanations are NOT sent to the browser | ✅ |
| TC-QUIZ-03 | Quiz is saved | answers kept on the server for marking | ✅ |
| TC-QUIZ-04 | Unknown / malformed chapter | 404, the AI is not called (no cost) | ✅ |
| TC-QUIZ-05 | Question count 2 / 3 / 11 | 400 / 200 / 400 | ✅ |
| TC-QUIZ-06 | AI reply with 2 options, or not JSON | 502 "expected format", nothing saved | ✅ |
| TC-QUIZ-07 | All answers right | 5 / 5 | ✅ |
| TC-QUIZ-08 | Some answers wrong | each answer marked, right answer and explanation given | ✅ |
| TC-QUIZ-09 | Attempt saved | topic scores; topics below 70% listed as weak | ✅ |
| TC-QUIZ-10 | Too few answers; choice 4 or -1 | 400 | ✅ |
| TC-QUIZ-11 | Submit another student's quiz | 404 | ✅ |
| TC-QUIZ-12 | Unknown / malformed quiz id | 404 | ✅ |
| TC-QUIZ-13 | Past results | only the student's own, newest first, with chapter title | ✅ |
| TC-QUIZ-14 | 12 past results | only the last 10 shown | ✅ |
| TC-QUIZ-15 | Quiz page opens | asks for 5 questions on this chapter, shows them | ✅ |
| TC-QUIZ-16 | Submit button | off until every question is answered | ✅ |
| TC-QUIZ-17 | After submitting | score, right/wrong colours, explanations; answers locked | ✅ |
| TC-QUIZ-18 | Quiz cannot be made | error shown, "Try again" works | ✅ |

### 3.8 Picture scanner (integration with real OCR, `server/test/scan.api.test.ts`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-SCAN-01 | Scan without login | 401 | ✅ |
| TC-SCAN-02 | No photo chosen | 400 "JPG, PNG or WebP" | ✅ |
| TC-SCAN-03 | PDF or text file | 400 | ✅ |
| TC-SCAN-04 | Broken file named as PNG | 400 "not a readable image", no crash | ✅ |
| TC-SCAN-05 | Photo just over 8 MB | 400 "too large" | ✅ |
| TC-SCAN-06 | Page with 2 lines of text | exact text read, lines joined, confidence 60–100 | ✅ |
| TC-SCAN-07 | Scan saved | stored for the student's progress | ✅ |
| TC-SCAN-08 | JPG and WebP photos | read correctly | ✅ |
| TC-SCAN-09 | Blank photo | 422 "No readable text", nothing saved | ✅ |

### 3.9 Progress tracker (integration, `server/test/progress.api.test.ts`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-PROG-01 | Summary without login | 401 | ✅ |
| TC-PROG-02 | New student | all numbers 0, goal 10 minutes, only own class lines counted | ✅ |
| TC-PROG-03 | Two quizzes (80% and 40%) | average 60%, topics weakest first, weak topic "Tense" | ✅ |
| TC-PROG-04 | Another student | never sees this student's numbers | ✅ |
| TC-PROG-05 | Explained lines | class progress 3 of 5; "continue reading" is the latest chapter | ✅ |
| TC-PROG-06 | Two scans | scansDone 2 | ✅ |
| TC-PROG-07 | Studied today, yesterday, the day before | streak 3 | ✅ |
| TC-PROG-08 | Not yet today, but yesterday and before | streak kept: 2 | ✅ |
| TC-PROG-09 | A missed day | streak 1 | ✅ |
| TC-PROG-10 | Last studied 2 days ago | streak 0 | ✅ |
| TC-PROG-11 | Quiz today, explained line yesterday, scan 2 days ago | streak 3 | ✅ |
| TC-PROG-12 | 4 pings of 30 s | 2 minutes today, streak starts | ✅ |
| TC-PROG-13 | Ping of 0 / 1 / 60 / 61 / -5 / "30" seconds | 400 / 200 / 200 / 400 / 400 / 400 | ✅ |
| TC-PROG-14 | Ping without login | 401 | ✅ |
| TC-PROG-15 | Same chapter finished twice | counted once | ✅ |
| TC-PROG-16 | Malformed or missing chapter id | 400 | ✅ |

### 3.10 Voice assistant (unit `client/src/features/voice/speech.test.ts`, component `VoiceControls.test.tsx`)

| ID | Test case | Expected result | Status |
| --- | --- | --- | --- |
| TC-VOICE-01 | Browser without speech | nothing spoken, no crash | ✅ |
| TC-VOICE-02 | Read English | US English voice, slower rate | ✅ |
| TC-VOICE-03 | Read Bangla | Bangla (bn-BD) voice | ✅ |
| TC-VOICE-04 | No Bangla voice on the device | still tries, page can warn | ✅ |
| TC-VOICE-05 | New line while reading | old line stopped first | ✅ |
| TC-VOICE-06 | Reading ends or fails | page is told both times | ✅ |
| TC-VOICE-07 | Stop | speech cancelled | ✅ |
| TC-VOICE-08 | No speech recognition (not Chrome/Edge) | clear message | ✅ |
| TC-VOICE-09 | Student says "Next Line" | heard as "next line" | ✅ |
| TC-VOICE-10 | Microphone blocked / nothing heard | clear message for each | ✅ |
| TC-VOICE-11 | Voice buttons without speech | hidden | ✅ |
| TC-VOICE-12 | Listen in English, then Stop | reads the line; Stop turns on and off | ✅ |
| TC-VOICE-13 | No Bangla meaning yet | Bangla button off | ✅ |
| TC-VOICE-14 | Bangla on a device without a Bangla voice | warning shown | ✅ |
| TC-VOICE-15 | Says "next" | moves to the next line | ✅ |
| TC-VOICE-16 | Says "read" / an unknown word | reads the line / shows the help | ✅ |

## 4. Results

Last full run: **100 server tests, 46 client tests and 10 browser tests (156 in total), all passed.**

| Coverage | Statements | Branches | Functions |
| --- | --- | --- | --- |
| Server (`npm run test:coverage --prefix server`) | ~97% | ~81% | ~98% |

Client coverage is measured too (`client/coverage/index.html`, about 29% of statements). The component tests cover the logic,
login, Google sign-in, quiz and voice; the other pages are covered by the browser tests instead.

## 5. Bugs found by the tests

| Bug | Found by | Fix |
| --- | --- | --- |
| The Google button did not appear when Google's script was already loaded (for example, going from *Log in* to *Sign up*): it tried to draw before its box was on the page. | TC-UI-20 to TC-UI-23 | `GoogleButton.tsx` now draws the button in a second effect that runs after the box is on the page. |

## 6. Not tested automatically

- The real Google login screen (Google blocks automated logins). Checked by hand: see [GOOGLE-SIGN-IN.md](GOOGLE-SIGN-IN.md).
- Answers from the real OpenAI (they cost money and change each time). The code around them is tested with saved answers (TC-EXPL-03)
  and with a fake OpenAI server (TC-QUIZ-01 to 14).
- Speaking and hearing with a real microphone and speakers. The voice code is tested with fake browser speech (TC-VOICE-01 to 16).
