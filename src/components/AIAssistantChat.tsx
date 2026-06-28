import React, { useState, useRef, useEffect } from "react";
import { ChatMessage, Task } from "../types";
import { Send, Bot, User, Sparkles, RefreshCcw, HelpCircle, Calendar, Zap, Loader2 } from "lucide-react";

interface AIAssistantChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  currentTasks: Task[];
  wakeTime: string;
  sleepTime: string;
  onApplyScheduleUpdate: (updatedTasks: Task[]) => void;
  isLightMode: boolean;
}

export const AIAssistantChat: React.FC<AIAssistantChatProps> = ({
  messages,
  onSendMessage,
  currentTasks,
  wakeTime,
  sleepTime,
  onApplyScheduleUpdate,
  isLightMode,
}) => {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userQuery = inputText;
    setInputText("");
    setIsLoading(true);

    try {
      await onSendMessage(userQuery);
    } catch (err) {
      console.error("Chat error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    { label: "💡 Simplify my day", text: "I'm feeling very overwhelmed today. Please simplify my current tasks and give me only the absolute essentials to focus on." },
    { label: "📅 Add Grocery Trip", text: "I need to add a quick 30-minute trip to buy groceries around 6 PM, fits it in my day." },
    { label: "🚀 Clear afternoon", text: "I have an emergency meeting at 2 PM. Please reschedule all my afternoon tasks to start after 3:30 PM." },
    { label: "😴 Need a break", text: "I'm exhausted. Suggest a 15-minute quick recovery routine right now and push my remaining schedule back." }
  ];

  const handleQuickPrompt = async (text: string) => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      await onSendMessage(text);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full rounded-2xl overflow-hidden border border-white/[0.05] glass-panel bg-opacity-40">
      {/* Header */}
      <div className={`p-4 border-b flex items-center justify-between ${
        isLightMode ? "bg-violet-50/50 border-gray-100" : "bg-violet-950/10 border-white/[0.05]"
      }`}>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-gradient-primary rounded-lg">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">AI Life Saver</h2>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-emerald-500 font-medium">Ready to Optimize</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-xs font-mono text-gray-400">Model: gemini-3.5-flash</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[250px]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="p-4 bg-violet-500/10 rounded-full border border-violet-500/15">
              <Sparkles className="w-8 h-8 text-violet-400 animate-pulse" />
            </div>
            <div className="max-w-[280px]">
              <p className={`text-sm font-semibold mb-1 ${isLightMode ? "text-gray-800" : "text-white"}`}>
                Your Personal AI Commander
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                "Tell me how you are feeling, what's stressing you, or ask me to postpone, add, or reschedule tasks. I manage everything for you."
              </p>
            </div>
            
            {/* Quick Suggestions list */}
            <div className="grid grid-cols-1 gap-2 w-full pt-4">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickPrompt(p.text)}
                  className={`text-left p-2.5 rounded-xl text-xs border transition-all ${
                    isLightMode 
                      ? "bg-white border-gray-200 text-gray-700 hover:bg-gray-50" 
                      : "bg-[#16162a]/60 border-white/[0.05] text-gray-300 hover:bg-white/[0.03]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  msg.role === "user"
                    ? "bg-violet-600 border-violet-500 text-white"
                    : isLightMode ? "bg-white border-gray-200 text-violet-600" : "bg-[#18182d] border-white/[0.05] text-violet-400"
                }`}>
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-violet-600 text-white rounded-tr-none"
                    : isLightMode
                    ? "bg-gray-100 text-gray-800 rounded-tl-none border border-gray-200"
                    : "bg-[#18182f] text-gray-200 rounded-tl-none border border-white/[0.05]"
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <span className={`block text-[9px] mt-1.5 text-right font-mono ${
                    msg.role === "user" ? "text-violet-200" : "text-gray-400"
                  }`}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 mr-auto max-w-[85%]">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  isLightMode ? "bg-white border-gray-200 text-violet-600" : "bg-[#18182d] border-white/[0.05] text-violet-400"
                }`}>
                  <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                </div>
                <div className={`p-4 rounded-2xl rounded-tl-none text-xs ${
                  isLightMode ? "bg-gray-100 border border-gray-200 text-gray-500" : "bg-[#18182f] border border-white/[0.05] text-gray-400"
                }`}>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                    </span>
                    <span className="italic font-medium text-cyan-400 animate-pulse">Defeating procrastination...</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-tight text-gray-400">
                    Calculated planning in progress. No panic permitted.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className={`p-3 border-t ${
        isLightMode ? "bg-white border-gray-100" : "bg-[#10101d] border-white/[0.05]"
      }`}>
        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Adjust schedule, ask questions, explain anxiety..."
            disabled={isLoading}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm outline-hidden focus:ring-2 focus:ring-violet-500 transition-all ${
              isLightMode
                ? "bg-gray-100 border border-gray-200 text-gray-800"
                : "bg-[#16162a] border border-white/[0.08] text-white focus:bg-[#1a1a32]"
            }`}
            id="chat-input-text"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="p-2.5 rounded-xl bg-gradient-primary hover:opacity-90 text-white font-semibold transition-all shadow-md shrink-0 flex items-center justify-center disabled:opacity-50"
            id="chat-send-btn"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
