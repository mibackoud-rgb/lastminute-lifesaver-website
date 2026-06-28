import React from "react";
import { Task } from "../types";
import { Clock, Check, AlertCircle, Zap } from "lucide-react";
import { motion } from "motion/react";

interface TimelineProps {
  tasks: Task[];
  wakeTime: string; // "HH:MM"
  sleepTime: string; // "HH:MM"
  isLightMode: boolean;
  onSelectTask?: (task: Task) => void;
  activeTaskId: string | null;
}

export const Timeline: React.FC<TimelineProps> = ({
  tasks,
  wakeTime,
  sleepTime,
  isLightMode,
  onSelectTask,
  activeTaskId,
}) => {
  // Parse hour and minute from HH:MM string
  const parseTime = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number);
    return { hour: h || 0, minute: m || 0 };
  };

  const wake = parseTime(wakeTime);
  const sleep = parseTime(sleepTime);

  // Generate hourly slots
  const hours: number[] = [];
  const startHour = Math.max(0, wake.hour - 1);
  const endHour = Math.min(23, sleep.hour + 1);

  for (let i = startHour; i <= endHour; i++) {
    hours.push(i);
  }

  // Format hour number to "08:00" or "8 AM"
  const formatHourLabel = (h: number) => {
    const ampm = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12.toString().padStart(2, "0")}:00 ${ampm}`;
  };

  // Check if a task falls in this hour slot
  const getTasksForHour = (hour: number) => {
    return tasks.filter((task) => {
      if (!task.startTime || !task.endTime) return false;
      const start = parseTime(task.startTime);
      const end = parseTime(task.endTime);

      // Task overlaps with the hour if:
      // Start hour is equal to current hour
      // Or task spans across this hour
      return start.hour === hour || (start.hour < hour && end.hour >= hour);
    });
  };

  const priorityColors = {
    high: "from-red-500/10 to-violet-500/15 border-red-500/30 text-red-400",
    medium: "from-amber-500/10 to-violet-500/15 border-amber-500/30 text-amber-400",
    low: "from-green-500/10 to-violet-500/15 border-green-500/30 text-green-400",
  };

  const priorityColorsLight = {
    high: "from-red-50 to-violet-50 border-red-200 text-red-700",
    medium: "from-amber-50 to-violet-50 border-amber-200 text-amber-700",
    low: "from-green-50 to-violet-50 border-green-200 text-green-700",
  };

  return (
    <div className={`p-5 rounded-2xl border ${
      isLightMode ? "bg-white border-gray-100 shadow-xs" : "bg-[#111122] border-white/[0.05] glass-panel"
    }`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold tracking-tight uppercase flex items-center gap-2">
          <Clock className="w-4 h-4 text-violet-400" /> Hourly Focus Schedule
        </h3>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400">
          Auto Plan
        </span>
      </div>

      <div className="space-y-1 relative pl-2 border-l border-white/[0.06] ml-2">
        {hours.map((hour) => {
          const hourTasks = getTasksForHour(hour);

          return (
            <div key={hour} className="relative flex gap-4 py-2 group">
              {/* Hour Label */}
              <div className="w-16 shrink-0 text-right">
                <span className={`font-mono text-xs font-semibold tracking-wider ${
                  isLightMode ? "text-gray-400 group-hover:text-gray-600" : "text-gray-500 group-hover:text-gray-300"
                }`}>
                  {formatHourLabel(hour)}
                </span>
              </div>

              {/* Hour Indicator Node */}
              <div className="absolute left-[-13px] top-4 w-2 h-2 rounded-full border bg-[#111122] border-white/20 group-hover:bg-violet-400 group-hover:border-violet-400 transition-colors" />

              {/* Scheduled Tasks list for this hour */}
              <div className="flex-1 space-y-2">
                {hourTasks.length === 0 ? (
                  <div className="h-6 flex items-center">
                    <span className={`text-xs italic ${isLightMode ? "text-gray-300" : "text-gray-700"}`}>
                      buffer / break
                    </span>
                  </div>
                ) : (
                  hourTasks.map((task) => {
                    const isSelected = activeTaskId === task.id;
                    const isDone = task.status === "done";

                    return (
                      <motion.div
                        key={task.id}
                        whileHover={{ scale: 1.01 }}
                        onClick={() => onSelectTask?.(task)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                          isLightMode 
                            ? isSelected 
                              ? "bg-violet-50 border-violet-400"
                              : isDone
                              ? "bg-gray-50/50 border-gray-200 opacity-60"
                              : priorityColorsLight[task.priority]
                            : isSelected
                            ? "bg-violet-950/30 border-violet-500"
                            : isDone
                            ? "bg-gray-950/20 border-gray-900 opacity-50"
                            : "bg-gradient-to-r " + priorityColors[task.priority]
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-semibold tracking-tight ${isDone ? "line-through opacity-70" : ""}`}>
                            {task.title}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {task.importance === "essential" && (
                              <Zap className="w-3 h-3 text-cyan-400 fill-current" />
                            )}
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-white/5 text-gray-400">
                              {task.duration}m
                            </span>
                          </div>
                        </div>

                        {/* Brief description & step count */}
                        <div className="flex justify-between items-center mt-1 text-[10px] text-gray-400">
                          <span className="truncate max-w-[120px]">{task.startTime} - {task.endTime}</span>
                          {task.steps.length > 0 && (
                            <span className="font-mono">
                              {task.steps.filter(s => s.completed).length}/{task.steps.length} steps
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
