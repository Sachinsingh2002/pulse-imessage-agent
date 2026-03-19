export interface Goal {
  id: string;
  title: string;
  description: string;
  frequency: "daily" | "weekly" | "one-time" | "ongoing";
  createdAt: string;
  checkins: Checkin[];
  active: boolean;
}

export interface Checkin {
  timestamp: string;
  note: string;
  completed: boolean;
}

export interface DailyLog {
  date: string;
  mood?: string;
  reflection?: string;
  wins: string[];
  blockers: string[];
}

export interface UserPreferences {
  name: string;
  location: string;
  timezone: string;
  wakeTime: string;
}

export interface ConversationEntry {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface MemoryStore {
  goals: Goal[];
  dailyLogs: DailyLog[];
  preferences: UserPreferences;
  conversationHistory: ConversationEntry[];
  facts: string[];
}
