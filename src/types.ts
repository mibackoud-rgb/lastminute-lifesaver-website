export interface MicroStep {
  id: string;
  text: string;
  completed: boolean;
  duration?: number; // optional expected duration in minutes
}

export type PriorityType = "high" | "medium" | "low";
export type ImportanceType = "essential" | "optional";
export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: PriorityType;
  deadline: string; // "HH:MM" 24h format
  importance: ImportanceType;
  duration: number; // in minutes
  status: TaskStatus;
  startTime?: string; // "HH:MM" 24h format, assigned by schedule engine
  endTime?: string; // "HH:MM" 24h format, assigned by schedule engine
  aiSuggestion?: string;
  steps: MicroStep[];
  actualMinutesSpent?: number;
  streakDays?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface ProductivityStats {
  score: number; // 0-100
  tasksCompleted: number;
  totalTasks: number;
  streakCount: number;
  totalMinutesProductive: number;
}

export interface SchedulePlan {
  wakeTime: string; // "HH:MM"
  sleepTime: string; // "HH:MM"
  tasks: Task[];
  lunchTime?: string; // "HH:MM"
  dinnerTime?: string; // "HH:MM"
}
