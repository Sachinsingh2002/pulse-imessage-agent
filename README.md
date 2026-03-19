# ⚡ Pulse

**Your daily accountability partner that lives in iMessage.**

> Text "gm" and get your weather, priorities, and a nudge. Check in on goals throughout the day. It remembers everything.

---

## What is Pulse?

Pulse is an AI-powered iMessage agent that acts as your personal accountability partner. No app to open, no dashboard to check — just text it like you would a friend.

**Explain it to a friend in one sentence:** *"I text this number good morning and it gives me my weather, reminds me of my goals, and keeps me honest all day."*

### What it does

| Text this | Get this |
|-----------|----------|
| `gm` / `good morning` | ☀️ Weather + your priorities + motivational nudge |
| `goal: run 3x a week` | Tracks it. Asks you about it. Keeps score. |
| `just ran 5k` | Logs the check-in, celebrates your streak 🔥 |
| `how am I doing?` | Progress report across all your goals |
| `feeling stuck today` | Logs your mood, gives you a real pep talk |
| `eod` / `goodnight` | Evening reflection — wins, misses, what's tomorrow |
| anything else | Natural conversation with full memory of everything you've shared |

### What makes it different

- **It remembers everything.** Tell it your name, your job, your goals — it never forgets.
- **It tracks streaks.** Miss a day? It notices. Hit a streak? It celebrates.
- **It's just texting.** No app, no login, no UI. Open iMessage, start talking.
- **It connects the dots.** Evening reflections tie your whole day together.

---

## Setup

### Prerequisites

- **macOS** (iMessage is macOS-only)
- **[Bun](https://bun.sh)** runtime (`curl -fsSL https://bun.sh/install | bash`)
- **OpenAI API key** ([get one here](https://platform.openai.com/api-keys))
- **Full Disk Access** for your terminal (System Settings → Privacy & Security → Full Disk Access)

### Install

```bash
git clone https://github.com/YOUR_USERNAME/pulse-imessage-agent.git
cd pulse-imessage-agent
bun install
```

### Configure

```bash
cp .env.example .env
```

Edit `.env`:

```env
OPENAI_API_KEY=sk-your-key-here
ALLOWED_SENDER=+1234567890    # your phone number (leave blank for all)
DEFAULT_LOCATION=San Francisco # your city for weather
OPENAI_MODEL=gpt-4o-mini      # or gpt-4o for better responses
```

### Run

```bash
bun start
```

You'll see:

```
╔══════════════════════════════════════╗
║          ⚡ PULSE is alive           ║
║   your accountability partner        ║
║   listening for iMessages...         ║
╚══════════════════════════════════════╝
```

Now text your Mac's iMessage number from your phone. Try `gm`.

---

## Example Conversation

```
You:    gm
Pulse:  Good morning! ☀️ San Francisco: Partly cloudy, 58°F (H: 65° L: 52°)

        Here's your day:
        • 🏃 Run 3x/week — 1 of 3 done, keep it up
        • 📖 Read 30 min — on a 4-day streak 🔥

        Wednesday energy: you're halfway through the week.
        What's the one thing that would make today a win?

You:    just finished a 5k run
Pulse:  Let's go! 🏃‍♂️ That's 2 of 3 runs this week — one more
        and you've hit your goal. Logged it. 5-day streak alive.

You:    feeling kinda overwhelmed with work
Pulse:  I hear you. You've been crushing your health goals though —
        that's real momentum. What's the biggest thing on your
        plate right now? Sometimes just naming it helps.

You:    eod
Pulse:  Solid Wednesday 💪

        Wins today:
        ✓ 5k run (2/3 for the week)
        ✓ Read for 30 min

        You mentioned feeling overwhelmed at work — keep an eye
        on that tomorrow. Maybe pick ONE thing to tackle first.

        Sleep well. Tomorrow's a fresh start. 🌙
```

---

## Architecture

```
src/
├── index.ts      # iMessage SDK setup, message routing
├── agent.ts      # AI brain — OpenAI with function calling
├── memory.ts     # Persistent JSON store for goals, logs, facts
├── weather.ts    # Weather via wttr.in (no API key needed)
└── types.ts      # TypeScript interfaces
```

**How it works:**

1. `index.ts` watches for incoming iMessages using Photon's SDK
2. Each message is passed to `agent.ts`, which builds context from `memory.ts`
3. The AI decides what to do — respond conversationally, call tools (add goals, log check-ins, fetch weather), or both
4. Tool results feed back into the AI for a natural response
5. Everything is persisted to `data/memory.json` — goals, streaks, facts, conversation history

---

## Tech Stack

| Component | Choice | Why |
|-----------|--------|-----|
| iMessage SDK | [@photon-ai/imessage-kit](https://github.com/photon-hq/imessage-kit) | Type-safe, real-time message watching |
| AI | OpenAI GPT-4o-mini | Fast, cheap, great at function calling |
| Memory | Local JSON file | Zero dependencies, human-readable, portable |
| Weather | [wttr.in](https://wttr.in) | Free, no API key, reliable |
| Runtime | [Bun](https://bun.sh) | Fast, TypeScript-native, zero config |

---

## License

MIT
