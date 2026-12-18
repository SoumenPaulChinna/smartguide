# Sign in with Google (federated identity)

Students can log in with their Gmail / Google account instead of a password.
Google proves who the student is; SmartGuide never sees their Google password.

## How it works

```
Browser                         SmartGuide API                    Google
  │  1. "Sign in with Google"  ─────────────────────────────────────▶│
  │◀──────────────────────────────── 2. ID token (signed JWT) ───────│
  │  3. POST /api/auth/google {credential}  ─▶│
  │                                           │ 4. verify signature, expiry,
  │                                           │    audience = our client id
  │◀── 5. SmartGuide token + user ────────────│
```

1. The login page loads Google Identity Services and shows the Google button
   (only when the server has a `GOOGLE_CLIENT_ID`; `GET /api/auth/google/config`).
2. Google returns an **ID token** to the browser.
3. The browser sends it to `POST /api/auth/google`.
4. The server checks it with `google-auth-library` (`server/src/google.ts`).
5. The server finds the student by Google id, or by the same email (and links the accounts),
   or creates a new account. A new student is asked for their class first (`needsClass: true`).

## Set it up (5 minutes, free)

1. Open <https://console.cloud.google.com/> and create a project (for example `smartguide`).
2. **APIs & Services → OAuth consent screen**: User type *External*, app name *NCTB SmartGuide*,
   your email as support and developer contact. Add yourself and your teammates as **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:5173` and `http://localhost`
     (add your deployed address too, if you have one)
   - No redirect URI is needed.
4. Copy the **Client ID** (ends with `.apps.googleusercontent.com`) into `server/.env`:

   ```
   GOOGLE_CLIENT_ID=1234567890-abc...apps.googleusercontent.com
   ```

5. Restart `npm run dev`. The Google button now shows on the login and sign-up pages.

The client id is not a secret (it is visible in the browser), but do not commit your `.env` file.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| No Google button | `GOOGLE_CLIENT_ID` is empty, or the server was not restarted. |
| "origin is not allowed for the given client ID" | Add `http://localhost:5173` to *Authorized JavaScript origins*. It can take a few minutes to apply. |
| "Access blocked: app has not completed verification" | Add the Google account under *OAuth consent screen → Test users*. |
| "This account uses Google" on the password form | The account was made with Google: use the Google button. |
