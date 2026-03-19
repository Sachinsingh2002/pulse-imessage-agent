import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import type {
  MemoryStore,
  Goal,
  Checkin,
  DailyLog,
  ConversationEntry,
  UserPreferences,
} from "./types";

const DATA_DIR = join(import.meta.dir, "..", "data");
const STORE_PATH = join(DATA_DIR, "memory.json");
const MAX_CONVERSATION_HISTORY = 50;

function defaultStore(): MemoryStore {
  return {
    goals: [],
    dailyLogs: [],
    preferences: {
      name: "",
      location: process.env.DEFAULT_LOCATION || "San Francisco",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      wakeTime: "07:00",
    },
    conversationHistory: [],
    facts: [],
  };
}

function load(): MemoryStore {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(STORE_PATH)) return defaultStore();

  try {
    return JSON.parse(readFileSync(STORE_PATH, "utf-8"));
  } catch {
    return defaultStore();
  }
}

let store: MemoryStore = load();

function save() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

// ── Goals ──────────────────────────────────────────────

export function addGoal(
  title: string,
  description: string,
  frequency: Goal["frequency"] = "ongoing"
): Goal {
  const goal: Goal = {
    id: crypto.randomUUID().slice(0, 8),
    title,
    description,
    frequency,
    createdAt: new Date().toISOString(),
    checkins: [],
    active: true,
  };
  store.goals.push(goal);
  save();
  return goal;
}

export function logCheckin(
  goalId: string,
  note: string,
  completed: boolean = true
): Checkin | null {
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal) return null;

  const checkin: Checkin = {
    timestamp: new Date().toISOString(),
    note,
    completed,
  };
  goal.checkins.push(checkin);
  save();
  return checkin;
}

export function getActiveGoals(): Goal[] {
  return store.goals.filter((g) => g.active);
}

export function getAllGoals(): Goal[] {
  return store.goals;
}

export function findGoalByName(query: string): Goal | undefined {
  const q = query.toLowerCase();
  return store.goals.find(
    (g) =>
      g.active &&
      (g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q))
  );
}

export function archiveGoal(goalId: string): boolean {
  const goal = store.goals.find((g) => g.id === goalId);
  if (!goal) return false;
  goal.active = false;
  save();
  return true;
}

export function getGoalProgress(goal: Goal): {
  total: number;
  completed: number;
  streak: number;
  lastCheckin: string | null;
} {
  const completed = goal.checkins.filter((c) => c.completed).length;
  let streak = 0;
  const sorted = [...goal.checkins]
    .filter((c) => c.completed)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

  if (sorted.length > 0) {
    streak = 1;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].timestamp);
      const curr = new Date(sorted[i].timestamp);
      const diffDays = Math.floor(
        (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays <= 1) streak++;
      else break;
    }
  }

  return {
    total: goal.checkins.length,
    completed,
    streak,
    lastCheckin: sorted[0]?.timestamp ?? null,
  };
}

// ── Daily Logs ─────────────────────────────────────────

function todayKey(): string {
  return new Date().toISOString().split("T")[0];
}

export function getTodayLog(): DailyLog {
  const today = todayKey();
  let log = store.dailyLogs.find((l) => l.date === today);
  if (!log) {
    log = { date: today, wins: [], blockers: [] };
    store.dailyLogs.push(log);
    save();
  }
  return log;
}

export function addWin(text: string) {
  const log = getTodayLog();
  log.wins.push(text);
  save();
}

export function addBlocker(text: string) {
  const log = getTodayLog();
  log.blockers.push(text);
  save();
}

export function setMood(mood: string) {
  const log = getTodayLog();
  log.mood = mood;
  save();
}

export function setReflection(text: string) {
  const log = getTodayLog();
  log.reflection = text;
  save();
}

export function getRecentLogs(days: number = 7): DailyLog[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return store.dailyLogs
    .filter((l) => new Date(l.date) >= cutoff)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// ── Preferences ────────────────────────────────────────

export function getPreferences(): UserPreferences {
  return store.preferences;
}

export function updatePreference<K extends keyof UserPreferences>(
  key: K,
  value: UserPreferences[K]
) {
  store.preferences[key] = value;
  save();
}

// ── Facts (arbitrary things the user tells the agent) ──

export function addFact(fact: string) {
  store.facts.push(fact);
  if (store.facts.length > 100) store.facts = store.facts.slice(-100);
  save();
}

export function getFacts(): string[] {
  return store.facts;
}

// ── Conversation History ───────────────────────────────

export function addMessage(role: "user" | "assistant", content: string) {
  store.conversationHistory.push({
    role,
    content,
    timestamp: new Date().toISOString(),
  });
  if (store.conversationHistory.length > MAX_CONVERSATION_HISTORY) {
    store.conversationHistory = store.conversationHistory.slice(
      -MAX_CONVERSATION_HISTORY
    );
  }
  save();
}

export function getRecentConversation(limit: number = 20): ConversationEntry[] {
  return store.conversationHistory.slice(-limit);
}

// ── Full context dump for AI ───────────────────────────

export function getFullContext(): string {
  const prefs = store.preferences;
  const goals = getActiveGoals();
  const todayLog = getTodayLog();
  const recentLogs = getRecentLogs(3);
  const facts = store.facts;

  const parts: string[] = [];

  if (prefs.name) parts.push(`User's name: ${prefs.name}`);
  parts.push(`Location: ${prefs.location}`);
  parts.push(`Timezone: ${prefs.timezone}`);

  if (goals.length > 0) {
    parts.push("\n--- Active Goals ---");
    for (const g of goals) {
      const progress = getGoalProgress(g);
      parts.push(
        `• "${g.title}" (${g.frequency}) — ${progress.completed} check-ins, ${progress.streak}-day streak`
      );
      if (progress.lastCheckin)
        parts.push(
          `  Last check-in: ${new Date(progress.lastCheckin).toLocaleDateString()}`
        );
    }
  }

  if (todayLog.wins.length || todayLog.blockers.length || todayLog.mood) {
    parts.push("\n--- Today ---");
    if (todayLog.mood) parts.push(`Mood: ${todayLog.mood}`);
    todayLog.wins.forEach((w) => parts.push(`✓ ${w}`));
    todayLog.blockers.forEach((b) => parts.push(`✗ Blocker: ${b}`));
  }

  if (recentLogs.length > 1) {
    parts.push("\n--- Recent Days ---");
    for (const log of recentLogs.slice(1)) {
      const summary = [
        log.mood ? `mood: ${log.mood}` : "",
        log.wins.length ? `${log.wins.length} wins` : "",
        log.blockers.length ? `${log.blockers.length} blockers` : "",
      ]
        .filter(Boolean)
        .join(", ");
      if (summary) parts.push(`${log.date}: ${summary}`);
    }
  }

  if (facts.length > 0) {
    parts.push("\n--- Things I Remember ---");
    facts.slice(-20).forEach((f) => parts.push(`• ${f}`));
  }

  return parts.join("\n");
}
