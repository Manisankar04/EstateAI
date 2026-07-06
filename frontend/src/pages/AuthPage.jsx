import React, { useState } from "react";
import { api } from "../services/api";
import { UserPlus, LogIn, Lock, Mail, User, Info, DollarSign, MapPin, Check } from "lucide-react";

export default function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Auth fields
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState(28);
  
  // Demographics / Preferences
  const [income, setIncome] = useState(1200000); // 12 Lakhs
  const [budget, setBudget] = useState(8000000); // 80 Lakhs
  const [prefCity, setPrefCity] = useState("Bangalore");
  const [prefArea, setPrefArea] = useState("Indiranagar");
  const [propType, setPropType] = useState("Apartment");
  const [bedrooms, setBedrooms] = useState(2);
  const [amenities, setAmenities] = useState("Gym, Swimming Pool, Security");
  const [purpose, setPurpose] = useState("Buy");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        // Log in
        const res = await api.login({ username, password });
        localStorage.setItem("token", res.access_token);
        // Get user profile
        const userProfile = await api.getMe();
        onLoginSuccess(userProfile);
      } else {
        // Sign up
        await api.signup({
          username,
          email,
          password,
          name,
          age: parseInt(age),
          income: parseFloat(income),
          budget: parseFloat(budget),
          preferred_city: prefCity,
          preferred_area: prefArea,
          property_type: propType,
          bedrooms: parseInt(bedrooms),
          amenities_required: amenities,
          purpose
        });
        
        // Auto-login after signup
        const res = await api.login({ username, password });
        localStorage.setItem("token", res.access_token);
        const userProfile = await api.getMe();
        onLoginSuccess(userProfile);
      }
    } catch (err) {
      setError(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-73px)] w-full flex items-center justify-center p-6 cyber-grid overflow-y-auto">
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/3 w-[300px] h-[300px] bg-neonCyan/10 rounded-full blur-[90px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-[300px] h-[300px] bg-neonPurple/10 rounded-full blur-[90px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-2xl my-8 glass-panel p-8 rounded-3xl border border-white/5 shadow-2xl">
        {/* Toggle Headers */}
        <div className="flex gap-4 mb-8 border-b border-white/5 pb-4">
          <button
            onClick={() => { setIsLogin(true); setError(""); }}
            className={`flex-1 py-3 text-center rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
              isLogin 
                ? "bg-gradient-to-r from-neonCyan/20 to-neonTeal/20 text-neonCyan border border-neonCyan/30 shadow-neonCyan/10" 
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
          
          <button
            onClick={() => { setIsLogin(false); setError(""); }}
            className={`flex-1 py-3 text-center rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
              !isLogin 
                ? "bg-gradient-to-r from-neonCyan/20 to-neonTeal/20 text-neonCyan border border-neonCyan/30 shadow-neonCyan/10" 
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Register & Onboard
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* STEP 1: Basic credentials */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Username</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-neonCyan focus:ring-1 focus:ring-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 placeholder-gray-500 text-sm outline-none transition-all"
                  placeholder="john_doe"
                />
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required={!isLogin}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-neonCyan focus:ring-1 focus:ring-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 placeholder-gray-500 text-sm outline-none transition-all"
                    placeholder="John Doe"
                  />
                  <Info className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                </div>
              </div>
            )}

            {!isLogin && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    required={!isLogin}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-neonCyan focus:ring-1 focus:ring-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 placeholder-gray-500 text-sm outline-none transition-all"
                    placeholder="john@example.com"
                  />
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                </div>
              </div>
            )}

            <div className={isLogin ? "sm:col-span-2" : "sm:col-span-2"}>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-neonCyan focus:ring-1 focus:ring-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 placeholder-gray-500 text-sm outline-none transition-all"
                  placeholder="••••••••"
                />
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 px-4 text-gray-100 text-sm outline-none transition-all"
                  min="18"
                />
              </div>
            )}
          </div>

          {/* STEP 2: Onboarding Preference capture (Signup only) */}
          {!isLogin && (
            <div className="border-t border-white/5 pt-6 flex flex-col gap-6">
              <h4 className="text-sm font-bold text-neonCyan font-mono tracking-wide uppercase">
                Step 2: Property Preference Onboarding
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Annual Income (INR)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={income}
                      onChange={(e) => setIncome(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 text-sm outline-none transition-all"
                    />
                    <DollarSign className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Target Budget (INR)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 text-sm outline-none transition-all"
                    />
                    <DollarSign className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Preferred City</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={prefCity}
                      onChange={(e) => setPrefCity(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 pl-10 pr-4 text-gray-100 text-sm outline-none transition-all"
                      placeholder="e.g. Bangalore"
                    />
                    <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Preferred Area</label>
                  <input
                    type="text"
                    value={prefArea}
                    onChange={(e) => setPrefArea(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 px-4 text-gray-100 text-sm outline-none transition-all"
                    placeholder="e.g. Indiranagar"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Bedrooms Required (BHK)</label>
                  <select
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full bg-[#0E0E22] border border-white/10 focus:border-neonCyan rounded-xl py-3 px-4 text-gray-100 text-sm outline-none transition-all"
                  >
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4 BHK</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Purpose</label>
                  <div className="flex gap-2">
                    {["Buy", "Rent", "Investment"].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPurpose(p)}
                        className={`flex-1 py-3 text-xs rounded-xl font-bold border transition-all ${
                          purpose === p
                            ? "bg-neonCyan/10 border-neonCyan text-neonCyan"
                            : "bg-white/5 border-white/5 text-gray-400 hover:border-white/10"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Property Type</label>
                  <div className="flex gap-2">
                    {["Apartment", "Villa", "Plot"].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPropType(t)}
                        className={`flex-1 py-3 text-xs rounded-xl font-bold border transition-all ${
                          propType === t
                            ? "bg-neonCyan/10 border-neonCyan text-neonCyan"
                            : "bg-white/5 border-white/5 text-gray-400 hover:border-white/10"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Required Amenities (Comma separated)</label>
                  <input
                    type="text"
                    value={amenities}
                    onChange={(e) => setAmenities(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-neonCyan rounded-xl py-3 px-4 text-gray-100 text-sm outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 mt-4 font-bold rounded-xl bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg shadow-neonCyan hover:shadow-neonTeal/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-darkBg border-t-transparent rounded-full animate-spin" />
            ) : isLogin ? (
              <>
                <LogIn className="w-5 h-5" />
                Sign In to Platform
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Complete Registration
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
