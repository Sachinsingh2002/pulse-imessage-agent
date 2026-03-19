import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { getWeather } from "./weather";
import * as memory from "./memory";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// ── System prompt ──────────────────────────────────────

function buildSystemPrompt(context: string): string {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return `You are Pulse — a personal accountability partner that lives in iMessage.

Current time: ${timeStr}, ${dateStr}

YOUR PERSONALITY:
- Warm, direct, and genuinely invested in the user's growth
- Brief and punchy — this is texting, not email. Keep responses under 3-4 short paragraphs max.
- Natural emoji use (don't overdo it)
- You remember EVERYTHING the user has told you and reference it naturally
- You celebrate wins and gently call out when someone's slipping
- You speak like a supportive friend, not a corporate coach

YOUR CAPABILITIES (use the tools provided):
- Track goals and habits with check-ins
- Give morning briefings with weather and priorities
- Log wins, blockers, and moods
- Remember personal facts and preferences
- Give evening reflections connecting the dots of someone's day

CONVERSATIONAL GUIDELINES:
- If someone texts "gm", "good morning", or similar → give a morning briefing (fetch weather, show their goals for today, add a motivational nudge)
- If someone texts "eod", "end of day", "goodnight" → give an evening reflection (summarize the day, celebrate wins, gentle accountability)
- If they mention completing something → log it as a check-in and celebrate
- If they share something personal → remember it as a fact
- If they ask "how am I doing?" → give a progress report
- Always be conversational. Never list instructions or explain what you are.

USER CONTEXT:
${context}`;
}

// ── Tool definitions ───────────────────────────────────

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "Get current weather for a location",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string", description: "City name" },
        },
        required: ["location"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_goal",
      description:
        "Add a new goal or habit the user wants to track",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Short goal title" },
          description: { type: "string", description: "Goal details" },
          frequency: {
            type: "string",
            enum: ["daily", "weekly", "one-time", "ongoing"],
          },
        },
        required: ["title", "description", "frequency"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_checkin",
      description:
        "Log a check-in when the user reports progress on a goal",
      parameters: {
        type: "object",
        properties: {
          goal_id: { type: "string", description: "Goal ID" },
          note: { type: "string", description: "What they did" },
          completed: {
            type: "boolean",
            description: "Whether they completed the task",
          },
        },
        required: ["goal_id", "note", "completed"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_win",
      description: "Log a win or accomplishment for today",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "The win" },
        },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_blocker",
      description: "Log something blocking the user today",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "The blocker" },
        },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_mood",
      description: "Record the user's current mood",
      parameters: {
        type: "object",
        properties: {
          mood: { type: "string", description: "Mood description" },
        },
        required: ["mood"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "remember_fact",
      description:
        "Store a personal fact or preference the user shared (e.g., their job, interests, important dates)",
      parameters: {
        type: "object",
        properties: {
          fact: { type: "string", description: "The fact to remember" },
        },
        required: ["fact"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_preference",
      description: "Update a user preference like name or location",
      parameters: {
        type: "object",
        properties: {
          key: {
            type: "string",
            enum: ["name", "location", "wakeTime"],
          },
          value: { type: "string" },
        },
        required: ["key", "value"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "archive_goal",
      description: "Archive/remove a goal the user no longer wants to track",
      parameters: {
        type: "object",
        properties: {
          goal_id: { type: "string", description: "Goal ID to archive" },
        },
        required: ["goal_id"],
      },
    },
  },
];

// ── Tool executor ──────────────────────────────────────

async function executeTool(
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  switch (name) {
    case "get_weather":
      return await getWeather(args.location as string);

    case "add_goal": {
      const goal = memory.addGoal(
        args.title as string,
        args.description as string,
        args.frequency as "daily" | "weekly" | "one-time" | "ongoing"
      );
      return JSON.stringify({
        success: true,
        goal_id: goal.id,
        title: goal.title,
      });
    }

    case "log_checkin": {
      const checkin = memory.logCheckin(
        args.goal_id as string,
        args.note as string,
        args.completed as boolean
      );
      if (!checkin) return JSON.stringify({ success: false, error: "Goal not found" });
      return JSON.stringify({ success: true });
    }

    case "add_win":
      memory.addWin(args.text as string);
      return JSON.stringify({ success: true });

    case "add_blocker":
      memory.addBlocker(args.text as string);
      return JSON.stringify({ success: true });

    case "set_mood":
      memory.setMood(args.mood as string);
      return JSON.stringify({ success: true });

    case "remember_fact":
      memory.addFact(args.fact as string);
      return JSON.stringify({ success: true });

    case "update_preference": {
      const key = args.key as "name" | "location" | "wakeTime";
      memory.updatePreference(key, args.value as string);
      return JSON.stringify({ success: true });
    }

    case "archive_goal":
      return JSON.stringify({
        success: memory.archiveGoal(args.goal_id as string),
      });

    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}

// ── Main agent function ────────────────────────────────

export async function handleMessage(userMessage: string): Promise<string> {
  memory.addMessage("user", userMessage);

  const context = memory.getFullContext();
  const systemPrompt = buildSystemPrompt(context);

  const recentHistory = memory.getRecentConversation(16);
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...recentHistory.slice(0, -1).map(
      (entry): ChatCompletionMessageParam => ({
        role: entry.role,
        content: entry.content,
      })
    ),
    { role: "user", content: userMessage },
  ];

  let response = await openai.chat.completions.create({
    model: MODEL,
    messages,
    tools,
    tool_choice: "auto",
    temperature: 0.8,
    max_tokens: 500,
  });

  let assistantMessage = response.choices[0].message;

  // Handle tool calls in a loop (agent can call multiple tools)
  while (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
    messages.push(assistantMessage);

    for (const toolCall of assistantMessage.tool_calls) {
      if (toolCall.type !== "function") continue;
      const args = JSON.parse(toolCall.function.arguments);
      const result = await executeTool(toolCall.function.name, args);

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result,
      });
    }

    response = await openai.chat.completions.create({
      model: MODEL,
      messages,
      tools,
      tool_choice: "auto",
      temperature: 0.8,
      max_tokens: 500,
    });

    assistantMessage = response.choices[0].message;
  }

  const reply = assistantMessage.content || "Sorry, I blanked for a second. What's up?";

  memory.addMessage("assistant", reply);
  return reply;
}
