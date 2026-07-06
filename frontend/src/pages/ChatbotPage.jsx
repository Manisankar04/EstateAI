import React, { useState, useEffect, useRef } from "react";
import { api } from "../services/api";
import { MessageSquare, Bot, Send, Brain, Sparkles, AlertCircle, HelpCircle } from "lucide-react";

export default function ChatbotPage({ user }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [nlpDiagnostics, setNlpDiagnostics] = useState({
    intent: "GENERAL",
    sentiment: "Neutral",
    entities: { budget: null, bedrooms: null, location: null, nearby_requirements: [] },
    keywords: []
  });

  const chatEndRef = useRef(null);

  const loadHistory = async () => {
    try {
      const history = await api.getChatHistory();
      // Remap structure
      const formatted = history.map((m) => ({
        sender: m.sender,
        text: m.message,
        timestamp: m.timestamp
      }));
      setMessages(formatted);
      
      // If history exists, extract last message nlp diagnostics
      const lastUserMsg = [...history].reverse().find(m => m.sender === "user");
      if (lastUserMsg && lastUserMsg.entities) {
        setNlpDiagnostics({
          intent: lastUserMsg.intent || "GENERAL",
          sentiment: lastUserMsg.sentiment || "Neutral",
          entities: JSON.parse(lastUserMsg.entities),
          keywords: []
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const query = textToSend || inputText;
    if (!query.trim()) return;

    if (!textToSend) setInputText("");

    // Append user message immediately
    setMessages((prev) => [...prev, { sender: "user", text: query }]);
    setLoading(true);

    try {
      const res = await api.sendMessage(query);
      
      // Append bot response
      setMessages((prev) => [...prev, { sender: "bot", text: res.reply }]);
      
      // Update NLP diagnostics
      if (res.nlp) {
        setNlpDiagnostics(res.nlp);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { sender: "bot", text: "I'm having trouble connecting to the AI brain right now. Please try again!" }]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPrompt = (promptText) => {
    handleSend(promptText);
  };

  const quickPrompts = [
    { label: "Check budget under 60 lakhs", val: "Check budget under 60 lakhs" },
    { label: "Explain buying process steps", val: "Explain the step by step property buying process" },
    { label: "Estimate loan options", val: "What are the interest rates on home loans and estimated EMI?" },
    { label: "Need 2 BHK near school", val: "Need 2 BHK property near school in Bangalore" }
  ];

  return (
    <div className="max-w-6xl w-full mx-auto py-12 px-6 flex flex-col gap-8 h-[calc(100vh-140px)]">
      {/* Title */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-mono text-neonCyan uppercase tracking-widest flex items-center gap-1.5">
          <Bot className="w-4 h-4 text-neonCyan animate-bounce" />
          Local Gemma-2b SLM Engine
        </span>
        <h2 className="text-2xl font-extrabold text-gray-100">AI Real Estate Broker</h2>
      </div>

      {/* Main Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden h-full items-stretch">
        {/* Left Side: Quick Actions */}
        <div className="lg:col-span-3 flex flex-col gap-4 overflow-y-auto pr-2">
          <h3 className="text-xs font-mono text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Quick Prompts
          </h3>
          <div className="flex flex-col gap-2">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickPrompt(qp.val)}
                className="w-full text-left p-3.5 rounded-xl glass-panel glass-card-hover border border-white/5 hover:border-neonCyan/30 text-xs font-medium text-gray-300 hover:text-white transition-all leading-snug"
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Chat Window */}
        <div className="lg:col-span-6 glass-panel rounded-3xl border border-white/5 flex flex-col overflow-hidden h-full">
          {/* Scrollable messages */}
          <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 gap-3">
                <Bot className="w-12 h-12 text-gray-700 animate-pulse" />
                <p className="text-sm font-medium">Hello {user.name}, I am your personal AI broker.</p>
                <p className="text-xs max-w-xs leading-relaxed">Ask me about property summaries, buying procedures, loan options, or filter properties in plain English.</p>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col max-w-[80%] ${
                    m.sender === "user" ? "self-end items-end" : "self-start items-start"
                  }`}
                >
                  <span className="text-[10px] font-mono text-gray-500 mb-1">
                    {m.sender === "user" ? "You" : "EstateAI"}
                  </span>
                  <div
                    className={`px-4 py-3 rounded-2xl text-xs leading-relaxed ${
                      m.sender === "user"
                        ? "bg-gradient-to-tr from-neonCyan/20 to-neonTeal/20 border border-neonCyan/30 text-white shadow-neonCyan/5"
                        : "bg-white/5 border border-white/5 text-gray-200"
                    }`}
                  >
                    {/* Render message with line breaks as simple paragraph splits */}
                    {m.text.split("\n").map((line, lIdx) => (
                      <p key={lIdx} className={line.trim() ? "mb-1.5" : "h-1.5"}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))
            )}
            
            {loading && (
              <div className="self-start flex items-center gap-2 bg-white/5 border border-white/5 px-4 py-3 rounded-2xl text-xs text-gray-400">
                <span className="w-2 h-2 bg-neonCyan rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-neonPurple rounded-full animate-bounce delay-100" />
                <span className="w-2 h-2 bg-neonViolet rounded-full animate-bounce delay-200" />
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Form input */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="border-t border-white/5 p-4 flex gap-2 items-center bg-black/10"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask anything or search e.g. 2BHK in Bangalore under 90L..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-neonCyan focus:ring-1 focus:ring-neonCyan transition-all"
            />
            <button
              type="submit"
              className="p-3 bg-gradient-to-r from-neonCyan to-neonTeal hover:scale-105 rounded-xl text-darkBg transition-transform"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right Side: NLP Diagnostics Console */}
        <div className="lg:col-span-3 glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-6 overflow-y-auto h-full">
          <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <Brain className="w-4 h-4 text-neonCyan animate-pulse" />
            <h3 className="font-extrabold text-sm text-gray-200 font-mono tracking-wider">NLP TELEMETRY</h3>
          </div>

          {/* Intent */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono text-gray-500 uppercase">Classified Intent</span>
            <span className="px-3 py-1.5 rounded-lg bg-neonCyan/10 border border-neonCyan/30 text-neonCyan text-xs font-bold text-center font-mono">
              {nlpDiagnostics.intent}
            </span>
          </div>

          {/* Sentiment */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono text-gray-500 uppercase">Sentiment Analysis</span>
            <span className={`px-3 py-1.5 rounded-lg text-xs font-bold text-center font-mono border ${
              nlpDiagnostics.sentiment === "Positive"
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : nlpDiagnostics.sentiment === "Negative"
                ? "bg-red-500/10 border-red-500/30 text-red-400"
                : "bg-gray-500/10 border-gray-500/30 text-gray-400"
            }`}>
              {nlpDiagnostics.sentiment}
            </span>
          </div>

          {/* Entities */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[10px] font-mono text-gray-500 uppercase">Extracted Entities</span>
            
            <div className="flex flex-col gap-2 text-xs font-mono">
              <div className="flex justify-between p-2 rounded bg-white/5 border border-white/5">
                <span className="text-gray-500">Budget:</span>
                <span className="text-gray-300 font-bold">
                  {nlpDiagnostics.entities.budget 
                    ? `₹${(nlpDiagnostics.entities.budget/100000).toFixed(1)}L` 
                    : "None"}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded bg-white/5 border border-white/5">
                <span className="text-gray-500">Bedrooms:</span>
                <span className="text-gray-300 font-bold">
                  {nlpDiagnostics.entities.bedrooms 
                    ? `${nlpDiagnostics.entities.bedrooms} BHK` 
                    : "None"}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded bg-white/5 border border-white/5">
                <span className="text-gray-500">Location:</span>
                <span className="text-gray-300 font-bold">
                  {nlpDiagnostics.entities.location || "None"}
                </span>
              </div>
              <div className="flex flex-col p-2 rounded bg-white/5 border border-white/5 gap-1">
                <span className="text-gray-500">Proximity:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {nlpDiagnostics.entities.nearby_requirements?.length > 0 ? (
                    nlpDiagnostics.entities.nearby_requirements.map((r, i) => (
                      <span key={i} className="text-[9px] font-bold bg-white/10 px-1.5 py-0.5 rounded text-gray-300 uppercase">
                        {r}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-600 text-[10px]">None detected</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Keywords */}
          {nlpDiagnostics.keywords?.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono text-gray-500 uppercase">Keywords Tokenized</span>
              <div className="flex flex-wrap gap-1">
                {nlpDiagnostics.keywords.map((kw, i) => (
                  <span key={i} className="text-[9px] font-bold font-mono bg-neonPurple/10 border border-neonPurple/30 text-neonPurple px-1.5 py-0.5 rounded-full">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
