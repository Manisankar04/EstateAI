import React from "react";
import { ArrowRight, Sparkles, Brain, Cpu, Database, Bot, TrendingUp } from "lucide-react";

export default function LandingPage({ setPage }) {
  return (
    <div className="relative min-h-[calc(100vh-73px)] w-full flex flex-col items-center justify-center py-20 px-6 overflow-hidden cyber-grid">
      {/* Glow backgrounds */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-neonPurple/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-neonCyan/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Hero Section */}
      <div className="relative z-10 max-w-4xl text-center flex flex-col items-center gap-6">
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel border border-neonCyan/20 text-neonCyan text-xs tracking-wider uppercase font-mono shadow-neonCyan/5">
          <Sparkles className="w-4 h-4 animate-spin text-neonCyan" />
          Autonomous Agentic AI Real Estate Ecosystem
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Redefining Real Estate with <br />
          <span className="text-gradient-cyan-purple">Intelligent Agentic AI</span>
        </h1>

        <p className="text-gray-400 text-lg max-w-2xl leading-relaxed">
          Onboard in seconds, query listings in plain English, view predictive matching scores, and experience our 5 autonomous AI agents managing your property journey from discovery to contract.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
          <button
            onClick={() => setPage("auth")}
            className="group flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-neonCyan to-neonTeal hover:from-neonTeal hover:to-neonCyan text-darkBg font-bold shadow-neonCyan hover:shadow-neonTeal/30 transition-all hover:scale-[1.03]"
          >
            Start Your Journey
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <a
            href="#features"
            className="px-8 py-4 rounded-xl glass-panel text-gray-200 hover:text-white border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all font-semibold"
          >
            Explore AI Engines
          </a>
        </div>
      </div>

      {/* Features Grid */}
      <div id="features" className="relative z-10 max-w-6xl w-full mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* ML Recommendation Card */}
        <div className="glass-panel glass-card-hover p-8 rounded-2xl flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-neonCyan/10 border border-neonCyan/30 flex items-center justify-center text-neonCyan">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-100">ML Recommendation</h3>
          <p className="text-gray-400 text-sm leading-relaxed">
            Utilizes Random Forest Regression and K-Means clustering to predict compatibility match percentages, explain match attributes via feature importance ratios, and segment demographic categories.
          </p>
        </div>

        {/* DL Behavior Prediction Card */}
        <div className="glass-panel glass-card-hover p-8 rounded-2xl flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-neonPurple/10 border border-neonPurple/30 flex items-center justify-center text-neonPurple">
            <Brain className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-100">LSTM Behavior Prediction</h3>
          <p className="text-gray-400 text-sm leading-relaxed">
            Processes sequential customer clicks, property details, and conversation gaps through a PyTorch LSTM network to predict buy intent percentages, active churn risks, and next category interests.
          </p>
        </div>

        {/* NLP & SLM Chatbot Card */}
        <div className="glass-panel glass-card-hover p-8 rounded-2xl flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-neonViolet/10 border border-neonViolet/30 flex items-center justify-center text-neonViolet">
            <Bot className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-100">NLP & Local SLM Chatbot</h3>
          <p className="text-gray-400 text-sm leading-relaxed">
            Extracts budgets, room requirements (BHK), and location entities using spaCy NLP. Powered by a local Gemma-2b SLM to advise on loans and summarize listing specifications.
          </p>
        </div>
      </div>

      {/* Glimpse of the Agents */}
      <div className="relative z-10 max-w-5xl w-full mt-32 glass-panel p-10 rounded-3xl border border-white/5 flex flex-col md:flex-row items-center gap-10">
        <div className="flex-1 flex flex-col gap-4">
          <span className="text-xs font-mono text-neonCyan uppercase tracking-widest">Self-Orchestrating Logic</span>
          <h2 className="text-3xl font-extrabold text-gray-100">
            Autonomous 5-Agent Automation Loop
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed">
            Watch the system work in the background. The **Perception**, **Memory**, **Reasoning**, **Planner**, and **Action** Agents continuously monitor clicks, audit past budgets, detect friction, draft engagement copies, and automatically schedule tentative showings.
          </p>
        </div>
        
        <div className="flex-1 w-full grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-neonCyan" />
            <span className="text-xs font-mono text-gray-300">Perception Agent</span>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-3">
            <Database className="w-5 h-5 text-neonPurple" />
            <span className="text-xs font-mono text-gray-300">Memory Agent</span>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-3">
            <Brain className="w-5 h-5 text-neonViolet" />
            <span className="text-xs font-mono text-gray-300">Reasoning Agent</span>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-3">
            <Bot className="w-5 h-5 text-neonCyan" />
            <span className="text-xs font-mono text-gray-300">Planner & Action</span>
          </div>
        </div>
      </div>
    </div>
  );
}
