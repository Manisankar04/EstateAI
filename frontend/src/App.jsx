import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import RecommendationPage from "./pages/RecommendationPage";
import ChatbotPage from "./pages/ChatbotPage";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import AdminPanel from "./pages/AdminPanel";
import { api } from "./services/api";

function App() {
  const [currentPage, setCurrentPage] = useState("landing");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Validate session on mount
  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          setCurrentPage("dashboard");
        } catch (err) {
          console.error("Session expired or invalid:", err);
          localStorage.removeItem("token");
        }
      }
      setLoading(false);
    };
    validateSession();
  }, []);

  const handleLoginSuccess = (profile) => {
    setUser(profile);
    setCurrentPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setCurrentPage("landing");
  };

  if (loading) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-darkBg text-neonCyan">
        <div className="flex flex-col items-center gap-4">
          <span className="w-12 h-12 border-4 border-neonCyan border-t-transparent rounded-full animate-spin shadow-neonCyan" />
          <span className="font-mono text-xs uppercase tracking-wider animate-pulse">Initializing EstateAI...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-darkBg text-gray-100 font-sans selection:bg-neonCyan/30 selection:text-white">
      {/* Global Navbar */}
      <Navbar 
        currentPage={currentPage} 
        setPage={setCurrentPage} 
        user={user} 
        onLogout={handleLogout} 
      />

      {/* Pages Router Content */}
      <main className="flex-1 flex flex-col items-center">
        {currentPage === "landing" && <LandingPage setPage={setCurrentPage} />}
        {currentPage === "auth" && <AuthPage onLoginSuccess={handleLoginSuccess} />}
        {currentPage === "dashboard" && user && (
          <Dashboard user={user} setUser={setUser} setPage={setCurrentPage} />
        )}
        {currentPage === "recommendations" && user && (
          <RecommendationPage user={user} />
        )}
        {currentPage === "chat" && user && (
          <ChatbotPage user={user} />
        )}
        {currentPage === "analytics" && <AnalyticsDashboard />}
        {currentPage === "admin" && <AdminPanel />}
      </main>

      {/* Footer */}
      <footer className="w-full glass-panel border-t border-white/5 py-6 px-6 text-center text-xs text-gray-500 font-mono">
        © 2026 EstateAI – Personalized Customer Onboarding and Engagement Platform. All Rights Reserved.
      </footer>
    </div>
  );
}

export default App;
