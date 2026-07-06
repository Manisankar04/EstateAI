import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import { User, Sparkles, TrendingUp, AlertTriangle, Home, Compass, MessageSquare, Save, Edit2, Check } from "lucide-react";

export default function Dashboard({ user, setUser, setPage }) {
  const [recommendationSummary, setRecommendationSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user.name,
    budget: user.budget,
    bedrooms: user.bedrooms,
    preferred_city: user.preferred_city,
    preferred_area: user.preferred_area,
    purpose: user.purpose,
    property_type: user.property_type,
  });

  const loadRecommendationData = async () => {
    try {
      const data = await api.getRecommendations();
      setRecommendationSummary(data);
    } catch (err) {
      console.error("Failed to load recommendations", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendationData();
  }, []);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updated = await api.updatePreferences(editForm);
      setUser(updated);
      setIsEditing(false);
      // Reload recommendation rankings
      await loadRecommendationData();
    } catch (err) {
      alert("Failed to update preferences: " + err.message);
      setLoading(false);
    }
  };

  if (loading && !recommendationSummary) {
    return (
      <div className="w-full min-h-[500px] flex items-center justify-center">
        <span className="w-12 h-12 border-4 border-neonCyan border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const behavior = recommendationSummary?.behavior || {
    purchase_intent: 30,
    churn_probability: 25,
    next_property_category: "Apartment",
  };

  const segment = recommendationSummary?.segment || "Affluent Home-Seekers";

  return (
    <div className="max-w-6xl w-full mx-auto py-12 px-6 flex flex-col gap-10">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row items-start justify-between gap-6 glass-panel p-8 rounded-3xl border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-neonCyan/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-neonCyan/10 border border-neonCyan/20 flex items-center justify-center text-neonCyan">
            <User className="w-8 h-8" />
          </div>
          <div>
            <span className="text-xs font-mono text-neonCyan uppercase tracking-widest">Customer Portal</span>
            <h2 className="text-2xl font-extrabold text-gray-100">Welcome Back, {user.name}!</h2>
            <p className="text-gray-400 text-sm mt-1">Profile: {user.username} | Email: {user.email}</p>
          </div>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white/5 border border-white/10 text-gray-200 hover:text-white hover:bg-white/10 transition-all"
        >
          <Edit2 className="w-4 h-4" />
          {isEditing ? "Cancel Editing" : "Modify Preferences"}
        </button>
      </div>

      {/* Editing Preference Modal Form */}
      {isEditing && (
        <form onSubmit={handleEditSubmit} className="glass-panel p-8 rounded-3xl border border-neonCyan/30 flex flex-col gap-6 animate-fadeIn">
          <h3 className="text-lg font-bold text-neonCyan font-mono">Edit Demographics & Preference Profiles</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Display Name</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Budget Target (INR)</label>
              <input
                type="number"
                value={editForm.budget}
                onChange={(e) => setEditForm({ ...editForm, budget: parseFloat(e.target.value) })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Bedrooms (BHK)</label>
              <input
                type="number"
                value={editForm.bedrooms}
                onChange={(e) => setEditForm({ ...editForm, bedrooms: parseInt(e.target.value) })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Target City</label>
              <input
                type="text"
                value={editForm.preferred_city}
                onChange={(e) => setEditForm({ ...editForm, preferred_city: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Target Area</label>
              <input
                type="text"
                value={editForm.preferred_area}
                onChange={(e) => setEditForm({ ...editForm, preferred_area: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Purpose</label>
              <select
                value={editForm.purpose}
                onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value })}
                className="w-full bg-[#0E0E22] border border-white/10 rounded-xl py-3 px-4 text-gray-100 text-sm outline-none focus:border-neonCyan text-white"
              >
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
                <option value="Investment">Investment</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="self-end px-6 py-3 bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg font-bold rounded-xl flex items-center gap-2 hover:scale-[1.02] transition-transform"
          >
            <Save className="w-4 h-4" />
            Save Profile Updates
          </button>
        </form>
      )}

      {/* AI Metrics Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* ML Segment Card */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-neonCyan">
            <Sparkles className="w-4 h-4" />
            ML K-Means Clustering
          </div>
          <h4 className="text-sm font-semibold text-gray-400 uppercase">Customer Segment</h4>
          <span className="text-xl font-bold text-gray-100 mt-2">{segment}</span>
          <p className="text-gray-500 text-xs mt-1 leading-relaxed">
            Identified by K-Means on budget limits, income, and age. Offers tailored recommendations.
          </p>
        </div>

        {/* DL Purchase Intent Card */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-neonPurple">
            <TrendingUp className="w-4 h-4" />
            DL PyTorch LSTM Model
          </div>
          <h4 className="text-sm font-semibold text-gray-400 uppercase">Purchase Intent</h4>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-gray-100">{behavior.purchase_intent}%</span>
            <span className="text-xs font-semibold text-neonCyan bg-neonCyan/10 px-2 py-0.5 rounded-full mb-1">
              High Intent
            </span>
          </div>
          <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden mt-1">
            <div 
              className="bg-gradient-to-r from-neonCyan to-neonTeal h-full rounded-full transition-all duration-1000"
              style={{ width: `${behavior.purchase_intent}%` }}
            />
          </div>
        </div>

        {/* DL Churn Risk Card */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-red-400">
            <AlertTriangle className="w-4 h-4" />
            LSTM Sequence Predictor
          </div>
          <h4 className="text-sm font-semibold text-gray-400 uppercase">Churn Probability</h4>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-gray-100">{behavior.churn_probability}%</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full mb-1 ${
              behavior.churn_probability > 50 ? "bg-red-500/25 text-red-400" : "bg-green-500/25 text-green-400"
            }`}>
              {behavior.churn_probability > 50 ? "At Churn Risk" : "Stable Active"}
            </span>
          </div>
          <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden mt-1">
            <div 
              className="bg-red-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${behavior.churn_probability}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Nav Options */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div 
          onClick={() => setPage("recommendations")}
          className="glass-panel glass-card-hover p-6 rounded-2xl flex items-center justify-between cursor-pointer border border-neonCyan/10"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neonCyan/10 flex items-center justify-center text-neonCyan">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-gray-200 text-sm">Explore Matches</h4>
              <p className="text-gray-500 text-xs mt-0.5">Ranked by Random Forest Regressor</p>
            </div>
          </div>
          <span className="text-neonCyan text-lg font-mono">→</span>
        </div>

        <div 
          onClick={() => setPage("chat")}
          className="glass-panel glass-card-hover p-6 rounded-2xl flex items-center justify-between cursor-pointer border border-neonPurple/10"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neonPurple/10 flex items-center justify-center text-neonPurple">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-gray-200 text-sm">AI Broker Chat</h4>
              <p className="text-gray-500 text-xs mt-0.5">Local Gemma SLM Assistant</p>
            </div>
          </div>
          <span className="text-neonPurple text-lg font-mono">→</span>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col justify-center">
          <span className="text-xs font-mono text-gray-400">Next Likely Category (DL Predictor)</span>
          <span className="text-lg font-bold text-gradient-cyan-purple mt-1 flex items-center gap-2">
            <Home className="w-4 h-4 text-neonCyan" />
            {behavior.next_property_category}
          </span>
        </div>
      </div>
    </div>
  );
}
