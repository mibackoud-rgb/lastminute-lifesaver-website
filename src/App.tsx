import React, { useState, useEffect, useRef } from "react";
import { Task, TaskStatus, ChatMessage, MicroStep, PriorityType, ImportanceType } from "./types";
import { AIAssistantChat } from "./components/AIAssistantChat";
import { TaskCard } from "./components/TaskCard";
import { Timeline } from "./components/Timeline";
import { StatsPanel } from "./components/StatsPanel";
import { Logo } from "./components/Logo";
import { 
  Sparkles, 
  Mic, 
  MicOff, 
  Calendar, 
  Plus, 
  Clock, 
  RotateCcw, 
  Settings, 
  Moon, 
  Sun,
  Loader2,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Play,
  Lightbulb
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Default starter tasks if none exist in localStorage
const DEFAULT_TASKS: Task[] = [
  {
    id: "task-1",
    title: "🌞 Day Launch & Briefing",
    description: "Align goals on the Last-Minute Life Saver. Check deadlines and verify urgent items.",
    priority: "high",
    deadline: "09:30",
    importance: "essential",
    duration: 30,
    status: "todo",
    startTime: "09:00",
    endTime: "09:30",
    aiSuggestion: "Open this dashboard first thing. Set your main intention right now.",
    steps: [
      { id: "step-1-1", text: "Check schedule for the day", completed: false },
      { id: "step-1-2", text: "List any newly received emails or assignments", completed: false }
    ],
  },
  {
    id: "task-2",
    title: "💻 Deep Focus Core Coding",
    description: "Work on critical full-stack features. Limit browser tabs and silence notifications.",
    priority: "high",
    deadline: "12:00",
    importance: "essential",
    duration: 90,
    status: "todo",
    startTime: "10:00",
    endTime: "11:30",
    aiSuggestion: "Launch your terminal, start the timer, and write the main algorithm first.",
    steps: [
      { id: "step-2-1", text: "Setup environment configuration", completed: false },
      { id: "step-2-2", text: "Implement core functional endpoints", completed: false },
      { id: "step-2-3", text: "Perform local linter tests", completed: false }
    ]
  },
  {
    id: "task-3",
    title: "🚶 Recharge & Stretching Loop",
    description: "Quick mental health buffer block. Avoid screens completely to rest eyes.",
    priority: "low",
    deadline: "13:00",
    importance: "optional",
    duration: 20,
    status: "todo",
    startTime: "11:40",
    endTime: "12:00",
    aiSuggestion: "Get up from your chair, stretch, and walk outside for 10 minutes.",
    steps: [
      { id: "step-3-1", text: "Walk around the building", completed: false },
      { id: "step-3-2", text: "Drink a tall glass of water", completed: false }
    ]
  }
];

export default function App() {
  // Theme state
  const [isLightMode, setIsLightMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("life-saver-theme");
    return saved === "light";
  });

  // Task list state
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("life-saver-tasks");
    return saved ? JSON.parse(saved) : DEFAULT_TASKS;
  });

  // Settings
  const [wakeTime, setWakeTime] = useState<string>(() => localStorage.getItem("life-saver-wake") || "08:00");
  const [sleepTime, setSleepTime] = useState<string>(() => localStorage.getItem("life-saver-sleep") || "23:00");
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Home Screen AI Input
  const [aiInput, setAiInput] = useState<string>("");
  const [isPlanning, setIsPlanning] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Chat conversation
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("life-saver-chat");
    return saved ? JSON.parse(saved) : [];
  });

  // Active Focus Mode Timer
  const [activeTimerId, setActiveTimerId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds

  // Voice recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);

  // Manual Add Form State
  const [showManualForm, setShowManualForm] = useState<boolean>(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualDesc, setManualDesc] = useState("");
  const [manualPriority, setManualPriority] = useState<PriorityType>("medium");
  const [manualImportance, setManualImportance] = useState<ImportanceType>("essential");
  const [manualDuration, setManualDuration] = useState<number>(30);
  const [manualDeadline, setManualDeadline] = useState("18:00");

  // Selected/Clicked Task for side info
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Save changes to localStorage on modify
  useEffect(() => {
    localStorage.setItem("life-saver-theme", isLightMode ? "light" : "dark");
  }, [isLightMode]);

  useEffect(() => {
    localStorage.setItem("life-saver-tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("life-saver-wake", wakeTime);
    localStorage.setItem("life-saver-sleep", sleepTime);
  }, [wakeTime, sleepTime]);

  useEffect(() => {
    localStorage.setItem("life-saver-chat", JSON.stringify(chatMessages));
  }, [chatMessages]);

  // Audio Beep Feedback Generator (Web Audio API)
  const playSoundBeep = (freq: number = 880, duration: number = 0.25) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context blocked or unsupported:", e);
    }
  };

  // Timer countdown hook
  useEffect(() => {
    let timerInterval: NodeJS.Timeout | null = null;
    
    if (activeTimerId !== null) {
      const activeTask = tasks.find(t => t.id === activeTimerId);
      if (!activeTask || activeTask.status === "done") {
        setActiveTimerId(null);
        return;
      }

      timerInterval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Timer expired!
            clearInterval(timerInterval!);
            playSoundBeep(987.77, 0.4); // B5 note
            
            // Mark task as completed
            setTasks(prevTasks => 
              prevTasks.map(t => 
                t.id === activeTimerId 
                  ? { ...t, status: "done" as TaskStatus, aiSuggestion: "Completed! Fantastic work defeating procrastination." } 
                  : t
              )
            );
            setActiveTimerId(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, [activeTimerId, tasks]);

  // Voice Recognition Handler
  const toggleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorText("Web Speech API is not supported in this browser. Please type directly.");
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
      playSoundBeep(600, 0.1);
    };

    recognition.onresult = (event: any) => {
      const resultText = event.results[0][0].transcript;
      setAiInput(resultText);
      setIsRecording(false);
      playSoundBeep(800, 0.1);
    };

    recognition.onerror = (err: any) => {
      console.error(err);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  // 1. Plan Day Action
  const handleAutoPlanMyDay = async () => {
    const query = aiInput.trim();
    if (!query) {
      setErrorText("Please write or speak what you want to achieve today.");
      return;
    }

    setIsPlanning(true);
    setErrorText(null);
    playSoundBeep(440, 0.1);

    try {
      const response = await fetch("/api/gemini/plan-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: query,
          wakeTime,
          sleepTime,
          currentTasks: tasks
        })
      });

      if (!response.ok) {
        throw new Error("Server failed to auto-plan daily schedule");
      }

      const data = await response.json();
      
      if (data.tasks && Array.isArray(data.tasks)) {
        // Assign a random ID to new tasks for safety
        const structuredTasks: Task[] = data.tasks.map((t: any, i: number) => ({
          ...t,
          id: t.id || `ai-task-${Date.now()}-${i}`,
          status: t.status || "todo",
          steps: t.steps ? t.steps.map((s: any, si: number) => ({
            id: s.id || `ai-step-${Date.now()}-${i}-${si}`,
            text: s.text,
            completed: s.completed || false,
            duration: s.duration
          })) : []
        }));

        setTasks(structuredTasks);
        setAiInput("");
        
        // Add motivational greeting as first message
        const welcomeMessage: ChatMessage = {
          id: `ai-msg-${Date.now()}`,
          role: "assistant",
          content: `⚡ **Day Plan Generated!**\n\nI have successfully converted your thoughts into a structured plan: ${data.reasoning || ""}\n\n*Next physical action:* **${structuredTasks[0]?.aiSuggestion || "Select your first task!"}**`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        setChatMessages(prev => [welcomeMessage, ...prev]);
        playSoundBeep(880, 0.3);
      } else {
        throw new Error("Invalid output layout from AI assistant");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || "Failed to analyze your request. Please check API settings.");
    } finally {
      setIsPlanning(false);
    }
  };

  // 2. Chat Send Action
  const handleSendMessage = async (text: string) => {
    const userMessage: ChatMessage = {
      id: `user-msg-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setChatMessages(prev => [...prev, userMessage]);
    playSoundBeep(550, 0.08);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: chatMessages.slice(-8), // send last 8 messages for context
          currentTasks: tasks,
          wakeTime,
          sleepTime
        })
      });

      if (!response.ok) {
        throw new Error("Assistant failed to formulate a response");
      }

      const data = await response.json();
      
      const assistantMessage: ChatMessage = {
        id: `assistant-msg-${Date.now()}`,
        role: "assistant",
        content: data.reply || "I am processing your schedule.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      setChatMessages(prev => [...prev, assistantMessage]);
      playSoundBeep(700, 0.15);

      // If the AI updated the schedule structure, apply it!
      if (data.tasksUpdated && data.tasks && Array.isArray(data.tasks)) {
        const cleanedTasks = data.tasks.map((t: any, i: number) => ({
          ...t,
          id: t.id || `chat-task-${Date.now()}-${i}`,
          status: t.status || "todo",
          steps: t.steps ? t.steps.map((s: any, si: number) => ({
            id: s.id || `chat-step-${Date.now()}-${i}-${si}`,
            text: s.text,
            completed: s.completed || false,
            duration: s.duration
          })) : []
        }));
        setTasks(cleanedTasks);
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: `err-msg-${Date.now()}`,
        role: "assistant",
        content: "⚠️ I encountered an error adjusting the schedule. Try repeating your request with less complexity.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      setChatMessages(prev => [...prev, errorMessage]);
    }
  };

  // 3. Toggle micro-steps checklist status
  const handleToggleStep = (taskId: string, stepId: string) => {
    playSoundBeep(1100, 0.05);
    setTasks(prevTasks =>
      prevTasks.map(t => {
        if (t.id === taskId) {
          const updatedSteps = t.steps.map(s => 
            s.id === stepId ? { ...s, completed: !s.completed } : s
          );
          return { ...t, steps: updatedSteps };
        }
        return t;
      })
    );
  };

  // 4. Start Countdown Timer for Task
  const handleStartTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    playSoundBeep(880, 0.2);
    setActiveTimerId(taskId);
    setTimeLeft(task.duration * 60); // convert minutes to seconds
  };

  // 5. Pause Task Countdown
  const handlePauseTask = () => {
    playSoundBeep(440, 0.2);
    setActiveTimerId(null);
  };

  // 6. Break Task into Steps (Explode Step Action)
  const handleBreakIntoSteps = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    playSoundBeep(650, 0.1);

    try {
      const response = await fetch("/api/gemini/breakdown-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskTitle: task.title,
          taskDescription: task.description,
          duration: task.duration
        })
      });

      if (!response.ok) throw new Error("Failed to breakdown steps");

      const data = await response.json();
      if (data.steps && Array.isArray(data.steps)) {
        const generatedSteps: MicroStep[] = data.steps.map((s: any, idx: number) => ({
          id: `bstep-${Date.now()}-${idx}`,
          text: s.text,
          completed: false,
          duration: s.duration
        }));

        setTasks(prevTasks =>
          prevTasks.map(t => 
            t.id === taskId 
              ? { ...t, steps: generatedSteps, aiSuggestion: data.aiSuggestion || t.aiSuggestion } 
              : t
          )
        );
        playSoundBeep(950, 0.2);
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("Could not automatically break down task. Please try again.");
    }
  };

  // 7. Individual Task Rescheduling / Postponement
  const handleRescheduleTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    playSoundBeep(600, 0.1);
    
    // Auto-advance task schedule by sending to rescheduled proxy
    const currentHourMin = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    
    try {
      const response = await fetch("/api/gemini/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks,
          currentTime: currentHourMin,
          wakeTime,
          sleepTime
        })
      });

      if (!response.ok) throw new Error("Failed to adaptive schedule");

      const data = await response.json();
      if (data.tasks && Array.isArray(data.tasks)) {
        const updated = data.tasks.map((t: any) => ({
          ...t,
          status: t.status || "todo",
          steps: t.steps || []
        }));
        setTasks(updated);

        const notice: ChatMessage = {
          id: `resched-msg-${Date.now()}`,
          role: "assistant",
          content: `🔄 **Adaptive Reschedule Success!**\n\nI adjusted your day starting from current time (${currentHourMin}): ${data.reasoning || ""}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        setChatMessages(prev => [notice, ...prev]);
        playSoundBeep(880, 0.2);
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("Adaptive rescheduling failed. Feel free to use the AI chat command to reorganize.");
    }
  };

  // 8. General Reschedule / Reset Day
  const handleAdaptiveRescheduleWholeDay = async () => {
    const currentHourMin = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    
    setIsPlanning(true);
    setErrorText(null);
    playSoundBeep(500, 0.15);

    try {
      const response = await fetch("/api/gemini/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks,
          currentTime: currentHourMin,
          wakeTime,
          sleepTime
        })
      });

      if (!response.ok) throw new Error("Adaptive schedule engine failed");

      const data = await response.json();
      if (data.tasks && Array.isArray(data.tasks)) {
        const updated = data.tasks.map((t: any) => ({
          ...t,
          status: t.status || "todo",
          steps: t.steps || []
        }));
        setTasks(updated);
        
        const welcomeMessage: ChatMessage = {
          id: `ai-resched-${Date.now()}`,
          role: "assistant",
          content: `⚡ **Adaptive Reschedule Done!**\n\nI processed all outstanding items and adjusted them around the current time **${currentHourMin}**.\n\n*Reasoning:* ${data.reasoning || ""}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        setChatMessages(prev => [welcomeMessage, ...prev]);
        playSoundBeep(900, 0.25);
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("Failed to adaptive reschedule remaining day.");
    } finally {
      setIsPlanning(false);
    }
  };

  // 9. Manual task add
  const handleAddManualTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    const newTask: Task = {
      id: `manual-task-${Date.now()}`,
      title: manualTitle,
      description: manualDesc,
      priority: manualPriority,
      deadline: manualDeadline || "23:59",
      importance: manualImportance,
      duration: Number(manualDuration) || 30,
      status: "todo",
      startTime: "12:00", // temp
      endTime: "12:30", // temp
      aiSuggestion: "Added manually. Set study timers to complete efficiently.",
      steps: []
    };

    setTasks(prev => [...prev, newTask]);
    setManualTitle("");
    setManualDesc("");
    setShowManualForm(false);
    playSoundBeep(1000, 0.1);
  };

  // 10. Status change (Todo / Done)
  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    playSoundBeep(900, 0.1);
    setTasks(prevTasks =>
      prevTasks.map(t => (t.id === taskId ? { ...t, status } : t))
    );
  };

  // 11. Delete task
  const handleDeleteTask = (taskId: string) => {
    playSoundBeep(300, 0.15);
    setTasks(prevTasks => prevTasks.filter(t => t.id !== taskId));
    if (selectedTask?.id === taskId) {
      setSelectedTask(null);
    }
    if (activeTimerId === taskId) {
      setActiveTimerId(null);
    }
  };

  // Clear all data & restart helper
  const handleClearAllData = () => {
    if (confirm("Are you sure you want to completely wipe your task history & start from fresh template?")) {
      playSoundBeep(250, 0.3);
      setTasks(DEFAULT_TASKS);
      setChatMessages([]);
      setActiveTimerId(null);
      localStorage.removeItem("life-saver-tasks");
      localStorage.removeItem("life-saver-chat");
    }
  };

  return (
    <div className={`min-h-screen font-sans antialiased select-none ${
      isLightMode ? "bg-slate-50 text-slate-800" : "bg-[#0a0a14] text-slate-200"
    }`}>
      
      {/* 1. Header Navigation Bar */}
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b ${
        isLightMode ? "bg-white/85 border-slate-200/60" : "bg-[#0f0f1d]/85 border-white/[0.05]"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Logo & Slogan */}
          <Logo isLightMode={isLightMode} className="w-10 h-10" />

          {/* Quick Actions Panel */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsLightMode(!isLightMode)}
              className={`p-2 rounded-xl border transition-all ${
                isLightMode 
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700" 
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.05] text-amber-400"
              }`}
              title="Toggle light/dark theme"
              id="theme-toggle"
            >
              {isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-semibold ${
                isLightMode 
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700" 
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.05]"
              }`}
              id="settings-toggle"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Daily Shift Limits</span>
            </button>

            <button
              onClick={handleClearAllData}
              className="px-3 py-1.5 rounded-xl border border-red-500/20 text-red-500 text-xs font-semibold hover:bg-red-500/10 transition-colors"
              id="wipe-data-btn"
            >
              Reset Space
            </button>
          </div>
        </div>
      </header>

      {/* Settings Panel Drawer */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`border-b overflow-hidden ${
              isLightMode ? "bg-white border-slate-200" : "bg-[#111124] border-white/[0.05]"
            }`}
          >
            <div className="max-w-3xl mx-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Active Wake-up Start Time (24h)
                </label>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-sm border outline-hidden ${
                    isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                  }`}
                  id="wake-time-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Target Sleep Wind-down Time (24h)
                </label>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-sm border outline-hidden ${
                    isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                  }`}
                  id="sleep-time-input"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Main Body Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Large AI Commander input Box (Hero Section) */}
        <div className={`p-6 sm:p-8 rounded-3xl border text-center relative overflow-hidden ${
          isLightMode 
            ? "bg-white border-slate-200 shadow-sm" 
            : "bg-radial from-[#1e1435]/40 via-[#0f0f1d]/90 to-[#0c0c16] border-white/[0.05] border-glow"
        }`}>
          {/* Subtle glowing orb backgrounds */}
          <div className="absolute top-[-40px] left-[20%] w-36 h-36 rounded-full bg-violet-600/10 blur-3xl" />
          <div className="absolute bottom-[-40px] right-[20%] w-36 h-36 rounded-full bg-cyan-600/10 blur-3xl" />

          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-2">
            What do you want to achieve today?
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 max-w-xl mx-auto mb-6 leading-relaxed">
            "Enter messy text describing your study prep, exam pressure, or hackathon sprints. I will convert it into a scheduled timeline with checkable steps."
          </p>

          <div className="max-w-2xl mx-auto">
            <div className={`relative flex items-center rounded-2xl border transition-all ${
              isLightMode 
                ? "bg-slate-50 border-slate-200 focus-within:border-slate-400" 
                : "bg-[#16162d]/90 border-white/[0.08] focus-within:border-violet-500/50"
            }`}>
              
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="e.g., Study chemistry chapter 3 for 1h, walk dog at 4pm, and prep project..."
                disabled={isPlanning}
                className="w-full pl-4 pr-12 py-4 text-sm bg-transparent outline-hidden"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAutoPlanMyDay();
                }}
                id="main-ai-prompt"
              />

              {/* Microphone 🎤 voice input button */}
              <button
                onClick={toggleVoiceInput}
                disabled={isPlanning}
                className={`absolute right-3 p-2.5 rounded-xl transition-all ${
                  isRecording 
                    ? "bg-red-500 text-white animate-pulse" 
                    : "hover:bg-white/5 text-gray-400 hover:text-white"
                }`}
                title="Input with your voice 🎤"
                id="voice-input-btn"
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
              <button
                onClick={handleAutoPlanMyDay}
                disabled={isPlanning || !aiInput.trim()}
                className="px-5 py-3 rounded-xl bg-gradient-primary hover:opacity-90 font-semibold text-xs tracking-wide uppercase text-white transition-all shadow-md flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                id="btn-auto-plan"
              >
                {isPlanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Scheduling...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Auto Plan My Day
                  </>
                )}
              </button>

              <button
                onClick={handleAdaptiveRescheduleWholeDay}
                disabled={isPlanning || tasks.length === 0}
                className={`px-5 py-3 rounded-xl text-xs uppercase font-semibold tracking-wide border transition-all flex items-center gap-2 ${
                  isLightMode
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                    : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.05] text-slate-300"
                }`}
                id="btn-reschedule-missed"
              >
                <RotateCcw className="w-4 h-4 text-cyan-400" /> Reschedule Remaining Day
              </button>
            </div>

            {errorText && (
              <p className="text-xs text-red-500 mt-3 font-medium flex items-center justify-center gap-1">
                <AlertCircle className="w-4 h-4" /> {errorText}
              </p>
            )}
          </div>
        </div>

        {/* Real-time Productivity Stats Score panel */}
        <StatsPanel tasks={tasks} isLightMode={isLightMode} />

        {/* Split Screen layout (Chat sidebar + live interactive calendar schedule planner) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left panel: AI Commander Chat (4cols) */}
          <div className="lg:col-span-5 h-[580px]">
            <AIAssistantChat
              messages={chatMessages}
              onSendMessage={handleSendMessage}
              currentTasks={tasks}
              wakeTime={wakeTime}
              sleepTime={sleepTime}
              onApplyScheduleUpdate={(updated) => setTasks(updated)}
              isLightMode={isLightMode}
            />
          </div>

          {/* Right panel: Live updating schedule (7cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Hour-by-hour visual calendar timeline */}
            <Timeline 
              tasks={tasks} 
              wakeTime={wakeTime} 
              sleepTime={sleepTime} 
              isLightMode={isLightMode}
              onSelectTask={(task) => setSelectedTask(task)}
              activeTaskId={selectedTask?.id || null}
            />

            {/* List header and manual adder toggle */}
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                Action Tasks Handling
              </h2>
              <button
                onClick={() => setShowManualForm(!showManualForm)}
                className="px-3 py-1.5 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                id="toggle-manual-form"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manual Task</span>
              </button>
            </div>

            {/* Manual Adder Form Panel */}
            <AnimatePresence>
              {showManualForm && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  onSubmit={handleAddManualTask}
                  className={`p-5 rounded-2xl border space-y-4 overflow-hidden ${
                    isLightMode ? "bg-white border-slate-200" : "bg-[#111124] border-white/[0.05]"
                  }`}
                  id="manual-task-form"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Title</label>
                      <input
                        type="text"
                        required
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        placeholder="e.g. Read Chemistry paper"
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-title"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Description</label>
                      <input
                        type="text"
                        value={manualDesc}
                        onChange={(e) => setManualDesc(e.target.value)}
                        placeholder="e.g. Focus on chapter 3 summary"
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-desc"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Priority</label>
                      <select
                        value={manualPriority}
                        onChange={(e) => setManualPriority(e.target.value as PriorityType)}
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-priority"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Importance</label>
                      <select
                        value={manualImportance}
                        onChange={(e) => setManualImportance(e.target.value as ImportanceType)}
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-importance"
                      >
                        <option value="essential">Essential</option>
                        <option value="optional">Optional</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Duration (mins)</label>
                      <input
                        type="number"
                        min="5"
                        max="300"
                        value={manualDuration}
                        onChange={(e) => setManualDuration(Number(e.target.value))}
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-duration"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-semibold">Deadline (24h)</label>
                      <input
                        type="time"
                        value={manualDeadline}
                        onChange={(e) => setManualDeadline(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl text-xs border outline-hidden ${
                          isLightMode ? "bg-slate-50 border-gray-200" : "bg-[#16162d] border-white/[0.08]"
                        }`}
                        id="manual-deadline"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        isLightMode ? "bg-slate-100 hover:bg-slate-200" : "bg-white/5 hover:bg-white/10"
                      }`}
                      id="manual-cancel"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-gradient-primary hover:opacity-90 text-white text-xs font-semibold"
                      id="manual-submit"
                    >
                      Insert Task
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Render action task cards lists */}
            <div className="space-y-4">
              {tasks.length === 0 ? (
                <div className="text-center p-8 rounded-2xl border border-dashed border-gray-800">
                  <p className="text-sm text-gray-500 mb-2">
                    No active tasks in your calendar.
                  </p>
                  <p className="text-xs text-gray-600">
                    Type your thoughts above and click "Auto Plan My Day" to begin.
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggleStep={handleToggleStep}
                    onStartTask={handleStartTask}
                    onPauseTask={handlePauseTask}
                    onBreakIntoSteps={handleBreakIntoSteps}
                    onRescheduleTask={handleRescheduleTask}
                    onStatusChange={handleStatusChange}
                    onDeleteTask={handleDeleteTask}
                    activeTimerId={activeTimerId}
                    timeLeft={timeLeft}
                    isLightMode={isLightMode}
                  />
                ))
              )}
            </div>

          </div>
        </div>

      </main>

      {/* Footer credits block */}
      <footer className={`py-8 text-center text-xs text-gray-500 border-t ${
        isLightMode ? "bg-white border-slate-100" : "bg-[#0b0b15] border-white/[0.04]"
      }`}>
        <p className="mb-1 font-semibold text-gray-400">
          The Last-Minute Life Saver © 2026
        </p>
        <p className="text-[10px] text-gray-600">
          Intelligent AI executive assistance engineered with Google Gemini 3.5. Powered by Google AI Studio.
        </p>
      </footer>
    </div>
  );
}
