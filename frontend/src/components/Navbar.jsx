import React from "react";
import { Home, Compass, MessageSquare, ShieldAlert, BarChart3, LogOut, User } from "lucide-react";

export default function Navbar({ currentPage, setPage, user, onLogout }) {
  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-white/5 px-6 py-4 flex items-center justify-between">
      <div 
        className="flex items-center gap-2 cursor-pointer" 
        onClick={() => setPage("landing")}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-neonCyan via-neonPurple to-neonViolet flex items-center justify-center shadow-neonCyan animate-pulse">
          <Home className="w-5 h-5 text-darkBg" />
        </div>
        <span className="text-xl font-bold tracking-wider text-gradient-cyan-purple font-mono">
          EstateAI
        </span>
      </div>

      <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
        {user ? (
          <>
            <button
              onClick={() => setPage("dashboard")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                currentPage === "dashboard"
                  ? "text-neonCyan bg-white/5 shadow-neonCyan/10 border border-neonCyan/30"
                  : "text-gray-400 hover:text-gray-100 hover:bg-white/5"
              }`}
            >
              <User className="w-4 h-4" />
              Dashboard
            </button>
            <button
              onClick={() => setPage("recommendations")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                currentPage === "recommendations"
                  ? "text-neonCyan bg-white/5 shadow-neonCyan/10 border border-neonCyan/30"
                  : "text-gray-400 hover:text-gray-100 hover:bg-white/5"
              }`}
            >
              <Compass className="w-4 h-4" />
              Find Properties
            </button>
            <button
              onClick={() => setPage("chat")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                currentPage === "chat"
                  ? "text-neonCyan bg-white/5 shadow-neonCyan/10 border border-neonCyan/30"
                  : "text-gray-400 hover:text-gray-100 hover:bg-white/5"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              AI Broker
            </button>
            <button
              onClick={() => setPage("analytics")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                currentPage === "analytics"
                  ? "text-neonCyan bg-white/5 shadow-neonCyan/10 border border-neonCyan/30"
                  : "text-gray-400 hover:text-gray-100 hover:bg-white/5"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
            </button>
            <button
              onClick={() => setPage("admin")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                currentPage === "admin"
                  ? "text-neonCyan bg-white/5 shadow-neonCyan/10 border border-neonCyan/30"
                  : "text-gray-400 hover:text-gray-100 hover:bg-white/5"
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              Admin Panel
            </button>
          </>
        ) : (
          <button
            onClick={() => setPage("landing")}
            className="text-gray-400 hover:text-gray-100 transition-colors"
          >
            Home Overview
          </button>
        )}
      </nav>

      <div className="flex items-center gap-4">
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end text-xs">
              <span className="font-semibold text-gray-200">{user.name}</span>
              <span className="text-gray-500 font-mono">ID: {user.username}</span>
            </div>
            <button
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg border border-transparent hover:border-red-500/20 transition-all"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setPage("auth")}
            className="px-5 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-neonCyan to-neonTeal hover:from-neonTeal hover:to-neonCyan text-darkBg shadow-neonCyan transition-all hover:scale-[1.02]"
          >
            Sign In / Get Started
          </button>
        )}
      </div>
    </header>
  );
}
