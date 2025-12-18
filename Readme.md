## Mineflayer AFK Helper Bot

Tiny Mineflayer bot that stays online, looks around, sleeps at night, and can optionally answer chat using Gemini if you add an API key and uncomment the chat block.

### Features
- Auto reconnect after disconnects.
- Anti-AFK jump on a jittered timer.
- Head tracking: looks at the closest player or mob within an 8-block radius.
- Auto sleep at night (finds a nearby bed within 4 blocks, sleeps, sends good night/morning chat).
- Optional Gemini chat replies with short, friendly answers (disabled by default; uncomment to enable).

### Requirements
- Minecraft Java server info (host/port) the bot can join.
- Credentials that match the auth flow you use (Ely.by shown in the sample config).
- Node-compatible runtime. Scripts assume Bun (`bun run bot.js`). If you prefer Node, run `node bot.js` instead.

### Environment Variables
Create a `.env` file next to `bot.js`:

```
MC_HOST=your.server.host
MC_PORT=25565
BOT_NAME=Ultronoid
ELY_PASSWORD=your_ely_password

# Optional: Gemini API key for chat replies
GEMINI_API=your_google_ai_key
```

Notes:
- `BOT_NAME` must match the account username for the auth provider you use.
- `ELY_PASSWORD` is required for Ely.by. If you use another auth method, adjust the Mineflayer options accordingly.
- Without `GEMINI_API`, the chat AI stays disabled (default code is commented out).

### Running the Bot
1) Install deps:
```
bun install
```

2) Start the bot:
```
bun run bot.js
```

If using Node instead of Bun, install with `npm install` and start with `node bot.js`.

### Optional: Enable Gemini Chat Replies
The Gemini call is already scaffolded but commented out.

Steps to enable:
1) Set `GEMINI_API` in `.env` to your Google AI Studio key.
2) In `bot.js`, uncomment:
	- The entire `askGemini` function under `// ================ GEMINI API =================`.
	- The chat handler block under `// ---------------- CHAT ----------------`.
3) (Optional) Keep or adjust the chat cooldown (`CHAT_COOLDOWN = 5000` ms) and max message length (100 chars) to avoid spam.

Behavior when enabled:
- The bot answers `ping` with `pong` immediately.
- Other chat messages (under 100 chars) are sent to Gemini with the prompt to reply in one short, friendly sentence.
- Responses over 100 chars are ignored to prevent spam.

### How It Works (bot flow)
- On `spawn`: starts anti-AFK jump, looking around, and auto-sleep loops.
- Looking: every `LOOK_INTERVAL` (400 ms) tracks the nearest entity within `LOOK_RADIUS` (8 blocks) and looks at its head.
- Anti-AFK: schedules a jump every 4.5–5.5 minutes, holds jump for ~400 ms.
- Sleep: every 5 seconds, if night (time 12541–23458) and a bed is within 4 blocks, sleep; sends good night/morning chat.
- Reconnect: on `end`, waits 10 seconds and restarts.

### Troubleshooting
- Make sure the account credentials match the auth server you use. The sample uses `sessionServer: "https://authserver.ely.by"`.
- If the bot cannot find a bed, ensure one is within 4 blocks when night starts.
- If Gemini replies fail, check the API key and uncommented code; errors are logged to the console. Rate limits or invalid keys will surface there.
- If you see version issues, set `version` in the Mineflayer options to your server version instead of `false`.

### Scripts
- `bun run bot.js` – start the bot (same for `bun run dev`).

### Safety & Etiquette
- Get permission before connecting bots to servers.
- Keep chat replies short; cooldown is included to reduce spam.
- Monitor console logs for kicks/errors; reconnect is automatic but repeated kicks mean you should adjust behavior.
