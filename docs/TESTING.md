# Software testing

How NCTB SmartGuide is tested, what is tested, and how to run the tests.
Every push and pull request runs all tests automatically on GitHub Actions
(**Actions** tab → *CI*), and the coverage and browser reports are saved there.

## 1. Test strategy (the testing pyramid)

| Level | What it checks | Tool | Where | Count |
| --- | --- | --- | --- | --- |
| **Unit** | One function on its own: no server, no database | Node test runner (`node:test`), Vitest | `server/test/units.test.ts`, `env`, `dbErrors`, `bookParser`; `client/src/**/*.test.ts` | 21 server + 17 client |
| **Integration (API)** | Real HTTP requests to the real Express app with a real MongoDB | `node:test` + `mongodb-memory-server` | `server/test/*.api.test.ts`, `api.test.ts` | 40 |
| **Component (UI)** | React pages in a simulated browser (jsdom); the server is faked | Vitest + React Testing Library | `client/src/features/login/*.test.tsx` | 9 |
| **End-to-end (system)** | A real Chrome uses the whole app: website + API + database | Playwright | `e2e/student-journey.spec.ts` | 7 |

Many small, fast tests at the bottom; a few slow, realistic ones at the top.

### Techniques used

- **Black-box testing**: tests use the API and the pages the way a student would, and check only what comes out.
- **Equivalence partitioning and boundary values**: class 5 / 6 / 10 / 11, password of 5 / 6 characters, sentence of 2 / 3 / 400 / 401 characters,
  XP of 49 / 50 at a level boundary.
- **Negative testing**: wrong password, forged tokens, expired tokens, unverified Google email, bad ids, regex characters in search.
- **Security testing**: passwords stored as bcrypt hashes, hashes never sent to the browser, the login error does not reveal
  which emails exist, search cannot be used for regex injection, a token signed with another secret is refused.
- **Test doubles (mocks / fakes)**: Google is replaced by a fake verifier (`setGoogleVerifier`) and the network by a fake `fetch`,
  so tests run offline and give the same result every time.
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

### 3.6 End-to-end (Playwright, `e2e/student-journey.spec.ts`)

| ID | Scenario | Status |
| --- | --- | --- |
| E2E-01 | A visitor opening `/reader` is sent to the login page | ✅ |
| E2E-02 | Sign up → dashboard greets the student → still logged in after reload | ✅ |
| E2E-03 | The same email cannot sign up twice | ✅ |
| E2E-04 | Log in with password → log out → back on the login page | ✅ |
| E2E-05 | Wrong password shows "Wrong email or password" | ✅ |
| E2E-06 | Reader shows Class 7 chapters, opens one, sentences are shown | ✅ |
| E2E-07 | Google button hidden when Google is not set up | ✅ |

## 4. Results

Last full run: **61 server tests, 26 client tests and 7 browser tests, all passed.**

| Coverage | Statements | Branches | Functions |
| --- | --- | --- | --- |
| Server (`npm run test:coverage --prefix server`) | ~81% | ~79% | ~93% |

Client coverage is measured too (`client/coverage/index.html`). It is low on purpose for now: the tests cover the logic
and the login and Google sign-in flow, while the other pages are covered by the browser tests instead.

## 5. Bugs found by the tests

| Bug | Found by | Fix |
| --- | --- | --- |
| The Google button did not appear when Google's script was already loaded (for example, going from *Log in* to *Sign up*): it tried to draw before its box was on the page. | TC-UI-20 to TC-UI-23 | `GoogleButton.tsx` now draws the button in a second effect that runs after the box is on the page. |

## 6. Not tested automatically

- The real Google login screen (Google blocks automated logins). Checked by hand: see [GOOGLE-SIGN-IN.md](GOOGLE-SIGN-IN.md).
- Answers from OpenAI (they cost money and change each time). The code around them is tested with saved answers (TC-EXPL-03).
