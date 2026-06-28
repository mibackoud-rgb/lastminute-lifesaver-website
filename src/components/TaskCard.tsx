import React, { useState, useEffect } from "react";
import { Task, TaskStatus } from "../types";
import { 
  Play, 
  Pause, 
  Trash2, 
  Sparkles, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  CornerDownRight, 
  RotateCcw,
  Zap
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TaskCardProps {
  task: Task;
  onToggleStep: (taskId: string, stepId: string) => void;
  onStartTask: (taskId: string) => void;
  onPauseTask: () => void;
  onBreakIntoSteps: (taskId: string) => void;
  onRescheduleTask: (taskId: string) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
  activeTimerId: string | null;
  timeLeft: number; // in seconds
  isLightMode: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onToggleStep,
  onStartTask,
  onPauseTask,
  onBreakIntoSteps,
  onRescheduleTask,
  onStatusChange,
  onDeleteTask,
  activeTimerId,
  timeLeft,
  isLightMode,
}) => {
  const [isBreakingDown, setIsBreakingDown] = useState(false);
  const isTimerActive = activeTimerId === task.id;

  // Format countdown time (MM:SS)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const priorityColors = {
    high: {
      bg: isLightMode ? "bg-red-50 text-red-700 border-red-200" : "bg-red-950/40 text-red-400 border-red-900/50",
      indicator: "bg-red-500",
    },
    medium: {
      bg: isLightMode ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-amber-950/40 text-amber-400 border-amber-900/50",
      indicator: "bg-amber-500",
    },
    low: {
      bg: isLightMode ? "bg-green-50 text-green-700 border-green-200" : "bg-green-950/40 text-green-400 border-green-900/50",
      indicator: "bg-green-500",
    },
  };

  const handleBreakdownClick = async () => {
    setIsBreakingDown(true);
    await onBreakIntoSteps(task.id);
    setIsBreakingDown(false);
  };

  // Percent of steps completed
  const stepsCount = task.steps.length;
  const completedStepsCount = task.steps.filter((s) => s.completed).count || task.steps.filter((s) => s.completed).length;
  const progressPercent = stepsCount > 0 ? Math.round((completedStepsCount / stepsCount) * 100) : 0;

  return (
    <motion.div
      layout
      id={`task-card-${task.id}`}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className={`relative p-5 rounded-xl border transition-all ${
        isTimerActive
          ? isLightMode
            ? "bg-violet-50/90 border-violet-300 ring-2 ring-violet-200 border-glow"
            : "bg-violet-950/20 border-violet-500/50 ring-2 ring-violet-500/10 border-glow"
          : task.status === "done"
          ? isLightMode
            ? "bg-gray-50/70 border-gray-200 opacity-75"
            : "bg-gray-950/20 border-gray-800/60 opacity-60"
          : isLightMode
          ? "bg-white border-gray-100 hover:border-gray-200 shadow-xs"
          : "bg-[#151528] border-white/[0.05] hover:border-white/[0.08]"
      }`}
    >
      {/* Top Bar (Priority, Timeline details, Delete) */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {/* Status Indicator */}
          <span className={`w-2.5 h-2.5 rounded-full ${priorityColors[task.priority].indicator}`} />
          
          <span className={`px-2 py-0.5 text-xs font-medium uppercase tracking-wider rounded-md border ${priorityColors[task.priority].bg}`}>
            {task.priority} Priority
          </span>

          {task.importance === "essential" && (
            <span className={`px-2 py-0.5 text-xs font-semibold rounded-md flex items-center gap-1 ${
              isLightMode ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-blue-950/40 text-blue-400 border-blue-900/50"
            }`}>
              <Zap className="w-3 h-3 text-cyan-400" /> Essential
            </span>
          )}

          {task.startTime && task.endTime && (
            <span className={`text-xs font-mono flex items-center gap-1 ${isLightMode ? "text-gray-500" : "text-gray-400"}`}>
              <Clock className="w-3.5 h-3.5" /> {task.startTime} - {task.endTime}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {task.status !== "done" && (
            <button
              onClick={() => onStatusChange(task.id, "done")}
              className={`p-1.5 rounded-lg hover:bg-green-500/10 text-green-500 transition-colors tooltip`}
              title="Mark as completed"
              id={`btn-complete-${task.id}`}
            >
              <CheckCircle className="w-4 h-4" />
            </button>
          )}
          {task.status === "done" && (
            <button
              onClick={() => onStatusChange(task.id, "todo")}
              className={`p-1.5 rounded-lg hover:bg-gray-500/10 text-gray-400 transition-colors`}
              title="Mark as incomplete"
              id={`btn-revert-${task.id}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onDeleteTask(task.id)}
            className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
            title="Delete task"
            id={`btn-delete-${task.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Title & Description */}
      <div className="mb-4">
        <h3 className={`text-base font-semibold leading-snug tracking-tight ${
          task.status === "done" 
            ? "line-through text-gray-500" 
            : isLightMode ? "text-gray-800" : "text-white"
        }`}>
          {task.title}
        </h3>
        {task.description && (
          <p className={`text-sm mt-1 leading-relaxed ${isLightMode ? "text-gray-500" : "text-gray-400"}`}>
            {task.description}
          </p>
        )}
      </div>

      {/* AI Suggestion Box */}
      {task.aiSuggestion && task.status !== "done" && (
        <div className={`p-2.5 mb-4 rounded-lg text-xs leading-relaxed border flex items-start gap-2 ${
          isLightMode 
            ? "bg-violet-50/50 border-violet-100 text-violet-800" 
            : "bg-violet-950/15 border-violet-500/10 text-violet-300"
        }`}>
          <Sparkles className="w-3.5 h-3.5 mt-0.5 text-violet-400 shrink-0" />
          <div>
            <span className="font-semibold text-violet-400">AI Next Step:</span> {task.aiSuggestion}
          </div>
        </div>
      )}

      {/* Steps Progress bar if micro-steps exist */}
      {stepsCount > 0 && (
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className={isLightMode ? "text-gray-500" : "text-gray-400"}>Action Steps Progress</span>
            <span className="font-mono font-medium text-violet-400">{progressPercent}%</span>
          </div>
          <div className="w-full h-1.5 bg-gray-200/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Checkable Steps (Micro-steps) */}
      {stepsCount > 0 && (
        <div className="space-y-2 mb-4 border-l border-gray-200/10 pl-3">
          {task.steps.map((step) => (
            <div 
              key={step.id} 
              className="flex items-start gap-2 text-xs"
              id={`step-${step.id}`}
            >
              <input
                type="checkbox"
                checked={step.completed}
                onChange={() => onToggleStep(task.id, step.id)}
                className="mt-0.5 rounded border-gray-400 text-violet-600 focus:ring-violet-500 cursor-pointer"
                id={`check-step-${step.id}`}
              />
              <span className={`leading-tight flex-1 ${
                step.completed 
                  ? "line-through text-gray-500" 
                  : isLightMode ? "text-gray-600" : "text-gray-300"
              }`}>
                {step.text} {step.duration ? `(${step.duration}m)` : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Active Timer Display */}
      {isTimerActive && (
        <div className="mb-4 p-3 rounded-lg flex items-center justify-between bg-violet-500/10 border border-violet-500/20">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
            </span>
            <span className="text-xs font-semibold text-violet-400">Focus Mode Active</span>
          </div>
          <div className="text-xl font-mono font-bold text-gradient tracking-wider">
            {formatTime(timeLeft)}
          </div>
        </div>
      )}

      {/* Action Footers */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.05]">
        {/* Deadline details */}
        <div className="text-xs flex items-center gap-1 font-mono text-gray-400">
          <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
          <span>Deadline: <strong className={isLightMode ? "text-gray-700" : "text-gray-200"}>{task.deadline || "None"}</strong></span>
        </div>

        <div className="flex items-center gap-2">
          {/* Break into steps (only if no steps exist or if explicitly requested) */}
          {stepsCount === 0 && (
            <button
              onClick={handleBreakdownClick}
              disabled={isBreakingDown}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all ${
                isLightMode 
                  ? "bg-violet-50 text-violet-700 hover:bg-violet-100 border border-violet-100" 
                  : "bg-violet-950/30 text-violet-300 hover:bg-violet-900/30 border border-violet-500/10"
              }`}
              id={`btn-breakdown-${task.id}`}
            >
              <Sparkles className="w-3 h-3 text-violet-400" />
              {isBreakingDown ? "Analyzing..." : "Explode Step"}
            </button>
          )}

          {/* Time management start action */}
          {task.status !== "done" && (
            isTimerActive ? (
              <button
                onClick={onPauseTask}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 flex items-center gap-1"
                id={`btn-pause-${task.id}`}
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
            ) : (
              <button
                onClick={() => onStartTask(task.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 flex items-center gap-1 shadow-sm"
                id={`btn-start-${task.id}`}
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Start
              </button>
            )
          )}

          {/* Individual Task Reschedule */}
          {task.status !== "done" && (
            <button
              onClick={() => onRescheduleTask(task.id)}
              className={`p-1.5 rounded-lg hover:bg-gray-500/10 text-gray-400 transition-colors`}
              title="Reschedule individual task"
              id={`btn-resched-${task.id}`}
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
