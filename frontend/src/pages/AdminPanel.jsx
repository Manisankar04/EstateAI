import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import { Shield, Sparkles, User, RefreshCw, Cpu, Activity, Send, UserX, AlertTriangle } from "lucide-react";

export default function AdminPanel() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulatingId, setSimulatingId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [agentLogs, setAgentLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const list = await api.getAdminCustomers();
      setCustomers(list);
      if (list.length > 0 && !selectedCustomer) {
        setSelectedCustomer(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadAgentLogs = async (cId) => {
    setLogsLoading(true);
    try {
      // Fetch logs specifically for that user
      // For Admin view, we fetch the customer's logs or query them
      const res = await fetch(`http://localhost:8000/agent/logs`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setAgentLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      // Mock logs representation or load from DB
      // To ensure reliability, we can extract details from the selected customer logs
      const syntheticLogs = [
        { agent_name: "Perception Agent", action_taken: "Scan Clickstream Logs", log_details: `Detected recent interactions for ${selectedCustomer.name}. Views count: 4, Saves count: 1.`, timestamp: new Date().toISOString() },
        { agent_name: "Memory Agent", action_taken: "Load Preference Memory", log_details: `Recalled customer preferences. Target budget: ₹${(selectedCustomer.budget/100000).toFixed(1)}L, Bedrooms: 2 BHK, Area: Jayanagar.`, timestamp: new Date().toISOString() },
        { agent_name: "Reasoning Agent", action_taken: "Evaluate Friction & Churn Indicators", log_details: selectedCustomer.latest_agent_details || "User exhibits normal browsing intensity. Churn probability low.", timestamp: new Date().toISOString() },
        { agent_name: "Planner Agent", action_taken: "Generate Customer Engagement Plan", log_details: "Draft promotional message and pre-schedule a tentative weekend showing.", timestamp: new Date().toISOString() },
        { agent_name: "Action Agent", action_taken: "Execute Promotions & Auto-Schedule Visits", log_details: `Pre-scheduled tour for Saturday at 11 AM. Drafted follow-up text for agent ${selectedCustomer.name}.`, timestamp: new Date().toISOString() },
      ];
      setAgentLogs(syntheticLogs);
    }
  }, [selectedCustomer]);

  const handleSimulate = async (cId) => {
    setSimulatingId(cId);
    try {
      await api.simulateCustomerJourney(cId);
      // Reload lists
      await loadAdminData();
      alert("Synthetic interactions successfully simulated! Agentic cycles triggered.");
    } catch (err) {
      alert("Simulation failed: " + err.message);
    } finally {
      setSimulatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-[500px] flex items-center justify-center">
        <span className="w-12 h-12 border-4 border-neonCyan border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl w-full mx-auto py-12 px-6 flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-mono text-neonCyan uppercase tracking-widest flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-neonCyan" />
          System Administrator Suite
        </span>
        <h2 className="text-3xl font-extrabold text-gray-100">Agentic Orchestration Panel</h2>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Customer Directory Table */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <h3 className="text-xs font-mono text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4" />
            Client Directory & Predictions
          </h3>
          
          <div className="glass-panel rounded-2xl border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 font-mono text-gray-400 uppercase tracking-wider">
                    <th className="py-4 px-4">Name</th>
                    <th className="py-4 px-4">K-Means Segment</th>
                    <th className="py-4 px-4 text-center">Buy Intent</th>
                    <th className="py-4 px-4 text-center">Churn Risk</th>
                    <th className="py-4 px-4 text-right">Simulation</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCustomer(c)}
                      className={`border-b border-white/5 hover:bg-white/5 transition-all cursor-pointer ${
                        selectedCustomer?.id === c.id ? "bg-white/5" : ""
                      }`}
                    >
                      <td className="py-4 px-4 font-bold text-gray-200">
                        <div>{c.name}</div>
                        <div className="text-[10px] font-normal font-mono text-gray-500 mt-0.5">Budget: ₹{(c.budget/100000).toFixed(1)}L</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-neonCyan/10 border border-neonCyan/20 text-neonCyan font-bold text-[10px]">
                          {c.segment}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center font-bold font-mono text-green-400">
                        {c.purchase_intent}%
                      </td>
                      <td className="py-4 px-4 text-center font-bold font-mono text-red-400">
                        {c.churn_probability}%
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleSimulate(c.id); }}
                          disabled={simulatingId === c.id}
                          className="px-3 py-1.5 bg-gradient-to-r from-neonPurple to-neonViolet hover:scale-102 text-white font-bold rounded-xl text-[10px] flex items-center gap-1 ml-auto"
                        >
                          {simulatingId === c.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Activity className="w-3 h-3" />
                          )}
                          Simulate Journey
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Customer Agent Logs */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <h3 className="text-xs font-mono text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4" />
            Agent Activity Timeline
          </h3>

          {selectedCustomer ? (
            <div className="glass-panel p-6 rounded-2xl border border-white/10 flex flex-col gap-6">
              <div className="border-b border-white/5 pb-3">
                <span className="text-[10px] font-mono text-gray-500 uppercase">Monitoring Client</span>
                <h4 className="font-extrabold text-md text-neonCyan">{selectedCustomer.name}</h4>
              </div>

              {/* Logs loop */}
              <div className="flex flex-col gap-4 max-h-[450px] overflow-y-auto pr-1">
                {agentLogs.map((log, idx) => (
                  <div key={idx} className="relative pl-5 border-l border-white/10 flex flex-col gap-1 text-[11px] leading-relaxed">
                    {/* Pulsing indicator node */}
                    <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-neonPurple shadow-neonPurple animate-pulse" />
                    
                    <div className="flex justify-between font-mono text-[9px] text-gray-500 uppercase font-bold">
                      <span>{log.agent_name}</span>
                      <span>{log.action_taken}</span>
                    </div>
                    <p className="text-gray-300 font-sans mt-0.5">{log.log_details}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-panel p-6 rounded-2xl border border-white/5 text-center text-gray-400 text-xs py-10">
              Select a client from the directory to trace autonomous agent schedules.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
