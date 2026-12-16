# Troubleshooting

**First step for any database problem:** run `npm run doctor` from the project root. It checks Node, your settings, the port, the DNS lookup, the network path and the database login, and prints the fix for the first thing that fails.

The server also keeps running when the database is down. The website shows a yellow strip at the top with the cause and a **How to fix** button.

## macOS

| Symptom | Cause | Fix |
| --- | --- | --- |
| Website says "The server is not running", or requests get **403** | Port 5000 is used by **AirPlay Receiver** | This project uses port 5050. Make sure `server/.env` has `PORT=5050` (or remove the PORT line). If you changed it, set the same port in `client/.env` as `VITE_API_URL=http://127.0.0.1:<port>`. |
| `querySrv ECONNREFUSED` or `querySrv ETIMEOUT` | The Mac's DNS (often campus Wi-Fi, a VPN or iCloud Private Relay) cannot look up Atlas | Add `DNS_SERVERS=8.8.8.8,1.1.1.1` to `server/.env`. Turn off VPN / Private Relay, or try a phone hotspot. |
| `Server selection timed out` | The Mac's IP is not on the Atlas access list, or the network blocks port 27017 | Atlas → Network Access → Add Current IP Address. Try a phone hotspot to rule out the network. |
| `connect ECONNREFUSED ::1:27017` with local MongoDB | Node used IPv6 for `localhost` | Use `127.0.0.1` instead of `localhost` in `MONGO_URI` (the server already prefers IPv4). |
| Local MongoDB not running | Homebrew service stopped | `brew services start mongodb-community` |
| `.env` cannot be found | Files starting with a dot are hidden in Finder | Press **Cmd + Shift + .** in Finder, or run `cp .env.example .env` in the `server` folder. |
| `sharp` fails to install on Apple Silicon | Old Node or a mixed Intel/ARM install | Install the ARM (Apple Silicon) build of Node 20+ from nodejs.org, delete `server/node_modules` and run `npm install` again. |

## All systems

| Message | Fix |
| --- | --- |
| `Invalid settings in server/.env` | The message lists each wrong line. `JWT_SECRET` needs 16+ characters; `MONGO_URI` must start with `mongodb://` or `mongodb+srv://`. |
| `bad auth` / `Authentication failed` | Wrong database username or password. Avoid `@ / : #` in the password and remove `< >`. |
| `querySrv ENOTFOUND` | The cluster address is a placeholder. Copy the real string from Atlas → Connect → Drivers. |
| `db already exists with different case` | Use lowercase `smartguide` after `.mongodb.net/`. |
| `EADDRINUSE` | The server is already running in another terminal. Close it or use another port. |
| `OPENAI_API_KEY is not set` | Add the key to `server/.env` and restart. Explain and quiz need it; nothing else does. |
| "Too many requests" | Limit of 20 AI requests per minute. Wait a minute. |
| Windows: "running scripts is disabled" | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use Command Prompt. |
| First scan is slow | Tesseract downloads its language data once. It needs internet. |

## Team set-up checklist

- Everyone uses the **same `MONGO_URI`**, shared privately (never on GitHub).
- Every member's **IP is on the Atlas Network Access list**. Home IPs change, so re-add if a working setup suddenly times out.
- Everyone uses **Node 20+** (`node -v`). The `.nvmrc` file says 22.
