import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client with safety checks
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is missing.");
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// 1. Natural Language Task Input & Day Planning API
app.post("/api/gemini/plan-day", async (req, res) => {
  try {
    const { input, wakeTime = "08:00", sleepTime = "23:00", currentTasks = [] } = req.body;
    
    if (!input || typeof input !== "string") {
      return res.status(400).json({ error: "Input text is required" });
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are 'The Last-Minute Life Saver' AI Executive Assistant. 
Your role is to help users manage chaotic or stressful days by breaking down and scheduling tasks automatically.
You MUST:
- Extract clear, structured tasks from the user's messy text input.
- Keep tasks simple, actionable, and between 15 to 90 minutes.
- Prioritize based on deadlines, urgency, and importance.
- Create a realistic hour-by-hour schedule starting no earlier than wakeTime (${wakeTime}) and finishing before sleepTime (${sleepTime}).
- Avoid any overlaps. Leave a 5-10 minute buffer between tasks.
- For each task, automatically generate a few small micro-steps (steps) to get started.
- Add an 'aiSuggestion' that gives the immediate next physical action the user should take (e.g. 'Pull out your calculus notebook now.').
- Merge or append safely if existing tasks (${JSON.stringify(currentTasks)}) are provided. Keep completed tasks as-is, and fit new ones around them.
- Be highly positive, encouraging, and clear. Avoid failure, guilt, or blame.`;

    const prompt = `User request/input text: "${input}"
Current wake-up time: ${wakeTime}
Current sleep time: ${sleepTime}
Current tasks already in planner: ${JSON.stringify(currentTasks)}

Please analyze, extract, optimize, and schedule everything.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, description: "Must be: high, medium, or low" },
                  deadline: { type: Type.STRING, description: "Target completion deadline time (format HH:MM), defaults to end of day if not specified" },
                  importance: { type: Type.STRING, description: "Must be: essential or optional" },
                  duration: { type: Type.INTEGER, description: "Duration in minutes (e.g., 30, 45, 60)" },
                  startTime: { type: Type.STRING, description: "Assigned start time in 24h format (HH:MM)" },
                  endTime: { type: Type.STRING, description: "Assigned end time in 24h format (HH:MM)" },
                  aiSuggestion: { type: Type.STRING, description: "Urgent next micro-action to start immediately" },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        text: { type: Type.STRING },
                        duration: { type: Type.INTEGER, description: "Estimated step duration in minutes" }
                      },
                      required: ["text"]
                    }
                  }
                },
                required: ["title", "description", "priority", "deadline", "importance", "duration", "startTime", "endTime", "aiSuggestion", "steps"]
              }
            },
            reasoning: { type: Type.STRING, description: "Quick motivational sentence of why this schedule is optimized this way" }
          },
          required: ["tasks", "reasoning"]
        }
      }
    });

    const resultText = response.text;
    res.json(JSON.parse(resultText || "{}"));
  } catch (error: any) {
    console.error("Plan Day Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate daily plan" });
  }
});

// 2. Micro-Step Breakdown API
app.post("/api/gemini/breakdown-task", async (req, res) => {
  try {
    const { taskTitle, taskDescription, duration } = req.body;
    if (!taskTitle) {
      return res.status(400).json({ error: "Task title is required" });
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are 'The Last-Minute Life Saver' AI Assistant.
Your task is to take a single task and explode it into 3 to 6 logical, ultra-actionable micro-steps.
Each step should represent a quick 5-to-15 minute segment, making it absolutely effortless to start.
Do not show overwhelm. Be very precise and practical.`;

    const prompt = `Task Title: "${taskTitle}"
Description: "${taskDescription || "None provided"}"
Total Available Duration: ${duration || 30} minutes.

Please break this down into micro-steps.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING, description: "The ultra-short action step" },
                  duration: { type: Type.INTEGER, description: "Estimated duration in minutes" }
                },
                required: ["text"]
              }
            },
            aiSuggestion: { type: Type.STRING, description: "Immediate next step suggestion to break procrastination" }
          },
          required: ["steps", "aiSuggestion"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Breakdown Error:", error);
    res.status(500).json({ error: error.message || "Failed to break down task" });
  }
});

// 3. AI Assistant Chat and Adaptive Rescheduling / Planner Mode
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { message, history = [], currentTasks = [], wakeTime = "08:00", sleepTime = "23:00" } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const ai = getGeminiClient();

    // Prepare system instructions with rich context
    const systemInstruction = `You are 'The Last-Minute Life Saver' AI Executive Assistant.
You are helping the user manage their day and defeat procrastination.
You have access to their current list of tasks in the planner: ${JSON.stringify(currentTasks)}.
The user's wake time is ${wakeTime} and sleep time is ${sleepTime}.

Your behavior:
1. Provide a direct, highly supportive, motivational answer to their questions or comments.
2. If they are stressed or tired, encourage them and offer a lighter modification or tip.
3. If the user asks to add, remove, reschedule, postpone, adjust, or completely re-optimize their tasks, DO SO!
4. When doing rescheduling, look at the current state of their tasks. Do not delete completed tasks unless asked. Move uncompleted ones.
5. In your response JSON, set 'tasksUpdated' to true if you are changing or updating the schedule in ANY way. Then provide the full, complete array of tasks including their updated start/end times in 'tasks'.
6. Keep the start/end times realistic, non-overlapping, and within wake/sleep times.
7. Always end your 'reply' with a clear next immediate physical action.`;

    // Construct history parts
    const chatParts: any[] = [];
    history.forEach((msg: any) => {
      chatParts.push({
        text: `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`
      });
    });
    chatParts.push({ text: `User: ${message}` });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: chatParts },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: "Friendly, direct advice in markdown, always finishing with an explicit next action" },
            tasksUpdated: { type: Type.BOOLEAN, description: "True if you adjusted the user schedule or modified tasks in any way" },
            tasks: {
              type: Type.ARRAY,
              description: "The complete set of updated tasks (include ALL current tasks, modified as requested, with unchanged ones kept identical). Only required if tasksUpdated is true.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  importance: { type: Type.STRING },
                  duration: { type: Type.INTEGER },
                  status: { type: Type.STRING },
                  startTime: { type: Type.STRING },
                  endTime: { type: Type.STRING },
                  aiSuggestion: { type: Type.STRING },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        text: { type: Type.STRING },
                        completed: { type: Type.BOOLEAN }
                      },
                      required: ["id", "text", "completed"]
                    }
                  }
                },
                required: ["id", "title", "description", "priority", "deadline", "importance", "duration", "status", "startTime", "endTime", "aiSuggestion", "steps"]
              }
            }
          },
          required: ["reply", "tasksUpdated"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message || "Failed to parse chat response" });
  }
});

// 4. Intelligent Dynamic Rescheduling API
app.post("/api/gemini/reschedule", async (req, res) => {
  try {
    const { tasks, currentTime = "12:00", wakeTime = "08:00", sleepTime = "23:00" } = req.body;
    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: "Tasks array is required" });
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are 'The Last-Minute Life Saver' AI Adaptive Scheduling Engine.
The user has missed or fallen behind on their schedule. The current time is now ${currentTime}.
You must dynamically restructure the schedule:
- Keep all already COMPLETED ('done') tasks exactly as they are.
- Shift all pending ('todo', 'in_progress') tasks so they start AT or AFTER ${currentTime}.
- Ensure tasks fit nicely before sleepTime (${sleepTime}).
- If there are too many tasks to realistically fit, prioritize 'essential' tasks, mark 'optional' tasks with shifted times, or warn/reassure the user in the reasoning.
- Keep the task IDs identical so they don't break.
- Provide a brief reassuring explanation of the changes.`;

    const prompt = `Current Time: ${currentTime}
User Sleep Time: ${sleepTime}
Tasks List: ${JSON.stringify(tasks)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  importance: { type: Type.STRING },
                  duration: { type: Type.INTEGER },
                  status: { type: Type.STRING },
                  startTime: { type: Type.STRING },
                  endTime: { type: Type.STRING },
                  aiSuggestion: { type: Type.STRING },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        text: { type: Type.STRING },
                        completed: { type: Type.BOOLEAN }
                      },
                      required: ["id", "text", "completed"]
                    }
                  }
                },
                required: ["id", "title", "description", "priority", "deadline", "importance", "duration", "status", "startTime", "endTime", "aiSuggestion", "steps"]
              }
            },
            reasoning: { type: Type.STRING, description: "Calm, reassuring summary of how the remaining day was adjusted" }
          },
          required: ["tasks", "reasoning"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Reschedule Error:", error);
    res.status(500).json({ error: error.message || "Failed to adjust schedule" });
  }
});

// Setup Vite Dev Server / Static Asset delivery
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Last-Minute Life Saver dev server running on http://localhost:${PORT}`);
  });
}

startServer();
