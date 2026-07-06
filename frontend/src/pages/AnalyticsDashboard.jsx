import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { Users, UserCheck, CheckSquare, AlertOctagon, Zap, Lightbulb, RefreshCw, Layers, TrendingUp } from "lucide-react";

export default function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const stats = await api.getAnalytics();
      setData(stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="w-full min-h-[500px] flex items-center justify-center">
        <span className="w-12 h-12 border-4 border-neonCyan border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Color scheme constants for Recharts
  const PIE_COLORS = ["#00f2fe", "#7f00ff", "#b900b9"];

  return (
    <div className="max-w-6xl w-full mx-auto py-12 px-6 flex flex-col gap-10">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-mono text-neonCyan uppercase tracking-widest flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            Agentic Ecosystem Analytics
          </span>
          <h2 className="text-3xl font-extrabold text-gray-100">Market & Behavior Dashboard</h2>
        </div>
        <button
          onClick={fetchAnalytics}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stats
        </button>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Total Customers */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-neonCyan/10 border border-neonCyan/20 flex items-center justify-center text-neonCyan">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase">Customers</span>
            <span className="text-xl font-bold text-gray-100">{data.total_customers}</span>
          </div>
        </div>

        {/* Active Leads */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-neonTeal/10 border border-neonTeal/20 flex items-center justify-center text-neonTeal">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase">Active Leads</span>
            <span className="text-xl font-bold text-gray-100">{data.active_leads}</span>
          </div>
        </div>

        {/* Conversions */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase">Conversions</span>
            <span className="text-xl font-bold text-gray-100">{data.conversions}</span>
          </div>
        </div>

        {/* Avg Churn Risk */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase">Churn Probability</span>
            <span className="text-xl font-bold text-gray-100">{data.avg_churn_risk}%</span>
          </div>
        </div>

        {/* Engagement Score */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4 col-span-2 md:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-neonPurple/10 border border-neonPurple/20 flex items-center justify-center text-neonPurple">
            <Zap className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase">Engagement Score</span>
            <span className="text-xl font-bold text-gray-100">{data.engagement_score}%</span>
          </div>
        </div>
      </div>

      {/* Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Line Chart: Daily Interactions */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-4">
          <h3 className="text-sm font-bold font-mono text-gray-300 uppercase tracking-wide flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-neonTeal" />
            Daily Interactive Activity (Last 5 Days)
          </h3>
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.line_chart_data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="date" stroke="#666" />
                <YAxis stroke="#666" />
                <Tooltip contentStyle={{ backgroundColor: "#0E0E22", borderColor: "#4facfe" }} />
                <Line type="monotone" dataKey="interactions" stroke="#4facfe" strokeWidth={3} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: K-Means Segmentation */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-4">
          <h3 className="text-sm font-bold font-mono text-gray-300 uppercase tracking-wide flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-neonCyan" />
            K-Means Customer Segments
          </h3>
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.bar_chart_data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="segment" stroke="#666" />
                <YAxis stroke="#666" />
                <Tooltip contentStyle={{ backgroundColor: "#0E0E22", borderColor: "#00f2fe" }} />
                <Bar dataKey="count" fill="#00f2fe" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Property Type Preferences */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col md:flex-row gap-6 items-center">
          <div className="flex-1 flex flex-col gap-4 w-full">
            <h3 className="text-sm font-bold font-mono text-gray-300 uppercase tracking-wide">
              Property Type distribution
            </h3>
            <div className="flex flex-col gap-3">
              {data.pie_chart_data.map((entry, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs border-b border-white/5 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                    <span className="text-gray-400 font-semibold">{entry.name}</span>
                  </div>
                  <span className="font-mono text-gray-200 font-bold">{entry.value} users</span>
                </div>
              ))}
            </div>
          </div>
          <div className="w-44 h-44 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.pie_chart_data}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.pie_chart_data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap: Area Interest Intensity */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col gap-4">
          <h3 className="text-sm font-bold font-mono text-gray-300 uppercase tracking-wide">
            Location Interest Heatmap Density
          </h3>
          <div className="flex flex-col gap-3">
            {data.heatmap_data.map((item, idx) => (
              <div key={idx} className="text-xs">
                <div className="flex justify-between font-mono text-[10px] text-gray-400 uppercase mb-1">
                  <span>{item.area}</span>
                  <span>{item.density} Searches</span>
                </div>
                <div className="w-full bg-white/5 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-neonPurple to-neonViolet h-full rounded-full"
                    style={{ width: `${Math.min(100, (item.density / 20) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Market Insights Feed */}
      <div className="glass-panel p-8 rounded-3xl border border-neonCyan/20 flex flex-col gap-6">
        <div className="flex items-center gap-2 border-b border-white/5 pb-3">
          <Lightbulb className="w-5 h-5 text-neonCyan animate-pulse" />
          <h3 className="text-sm font-extrabold text-gray-200 font-mono tracking-wider">GEN AI MARKET INSIGHTS</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.ai_insights.map((ins, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-400 leading-relaxed font-medium">
              {ins.split("**").map((part, pIdx) => {
                if (pIdx % 2 === 1) {
                  return <strong key={pIdx} className="text-gray-200">{part}</strong>;
                }
                return part;
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
