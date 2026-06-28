import React from "react";
import { Task, ProductivityStats } from "../types";
import { Award, Flame, CheckSquare, Hourglass, Activity } from "lucide-react";
import { motion } from "motion/react";

interface StatsPanelProps {
  tasks: Task[];
  isLightMode: boolean;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ tasks, isLightMode }) => {
  // Compute analytics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  
  // Calculate a mock but reactive streak
  const streakCount = totalTasks > 0 && completedTasks > 0 ? 3 : 0;
  
  // Calculate total productive minutes spent on finished tasks
  const totalMinutesProductive = tasks
    .filter((t) => t.status === "done")
    .reduce((acc, curr) => acc + curr.duration, 0);

  // Advanced scoring: weights tasks by importance and priority
  let totalPoints = 0;
  let earnedPoints = 0;

  tasks.forEach((t) => {
    let weight = 10; // low priority
    if (t.priority === "high") weight = 30;
    else if (t.priority === "medium") weight = 20;

    if (t.importance === "essential") weight += 15;

    totalPoints += weight;
    
    if (t.status === "done") {
      earnedPoints += weight;
    } else {
      // Partially complete based on steps
      const totalSteps = t.steps.length;
      if (totalSteps > 0) {
        const completedSteps = t.steps.filter((s) => s.completed).length;
        earnedPoints += weight * (completedSteps / totalSteps) * 0.4; // up to 40% credit for microsteps
      }
    }
  });

  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

  // Render a visual SVG sparkline representing focus density throughout the day
  const renderFocusChart = () => {
    if (tasks.length === 0) {
      return (
        <div className="h-24 flex items-center justify-center text-xs text-gray-500 italic">
          No task data to visualize
        </div>
      );
    }

    // Map tasks to progress values
    const dataPoints = tasks.map((t) => {
      if (t.status === "done") return 100;
      const total = t.steps.length;
      if (total === 0) return 0;
      return Math.round((t.steps.filter((s) => s.completed).length / total) * 100);
    });

    const width = 300;
    const height = 60;
    const padding = 10;
    const stepX = dataPoints.length > 1 ? (width - padding * 2) / (dataPoints.length - 1) : 0;

    let dAttr = "";
    if (dataPoints.length === 1) {
      dAttr = `M ${padding} ${height - padding - (dataPoints[0] / 100) * (height - padding * 2)} L ${width - padding} ${height - padding - (dataPoints[0] / 100) * (height - padding * 2)}`;
    } else {
      dAttr = dataPoints.reduce((acc, point, i) => {
        const x = padding + i * stepX;
        const y = height - padding - (point / 100) * (height - padding * 2);
        return acc + `${i === 0 ? "M" : "L"} ${x} ${y}`;
      }, "");
    }

    return (
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
          {/* Grid lines */}
          <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="rgba(255,255,255,0.04)" strokeDasharray="3,3" />
          
          {/* Main line */}
          <path
            d={dAttr}
            fill="none"
            stroke="url(#chartGradient)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing circles for points */}
          {dataPoints.map((point, i) => {
            const x = padding + i * stepX;
            const y = height - padding - (point / 100) * (height - padding * 2);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="4"
                fill={point === 100 ? "#10b981" : "#a78bfa"}
                stroke={isLightMode ? "#ffffff" : "#111122"}
                strokeWidth="1.5"
              />
            );
          })}

          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  };

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl border ${
      isLightMode ? "bg-white border-gray-100 shadow-xs" : "bg-[#111122] border-white/[0.05] glass-panel"
    }`}>
      {/* 1. Productivity Score */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
          <Award className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <div className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 leading-none mb-1">
            Productivity Score
          </div>
          <div className="text-xl font-bold tracking-tight text-gradient">
            {score}%
          </div>
        </div>
      </div>

      {/* 2. Tasks Completed */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <CheckSquare className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <div className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 leading-none mb-1">
            Tasks Handled
          </div>
          <div className={`text-xl font-bold tracking-tight ${isLightMode ? "text-gray-800" : "text-white"}`}>
            {completedTasks}/{totalTasks}
          </div>
        </div>
      </div>

      {/* 3. Daily Streak */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500">
          <Flame className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <div className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 leading-none mb-1">
            Focus Streak
          </div>
          <div className={`text-xl font-bold tracking-tight ${isLightMode ? "text-gray-800" : "text-white"}`}>
            {streakCount} Days
          </div>
        </div>
      </div>

      {/* 4. Total Minutes */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Hourglass className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <div className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 leading-none mb-1">
            Time Saved
          </div>
          <div className={`text-xl font-bold tracking-tight ${isLightMode ? "text-gray-800" : "text-white"}`}>
            {totalMinutesProductive} Mins
          </div>
        </div>
      </div>

      {/* Full Width Focus Sparkline */}
      <div className="col-span-2 md:col-span-4 mt-2 pt-3 border-t border-white/[0.04]">
        <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
          <span className="flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-violet-400 animate-pulse" /> Focus Completion Density (Tasks timeline)
          </span>
          <span className="font-mono text-[10px]">Real-Time Graph</span>
        </div>
        {renderFocusChart()}
      </div>
    </div>
  );
};
