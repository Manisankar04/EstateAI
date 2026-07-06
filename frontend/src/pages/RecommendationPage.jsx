import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import { Compass, Sparkles, Sliders, Shield, Star, MapPin, Sparkle, RefreshCw, X, MessageSquare, Image, Award } from "lucide-react";

export default function RecommendationPage({ user }) {
  const [recommendations, setRecommendations] = useState([]);
  const [filteredProps, setFilteredProps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Search Filters
  const [city, setCity] = useState(user?.preferred_city || "");
  const [propType, setPropType] = useState(user?.property_type || "");
  const [bedrooms, setBedrooms] = useState(user?.bedrooms !== undefined && user?.bedrooms !== null ? user.bedrooms.toString() : "");
  const [maxPrice, setMaxPrice] = useState(user?.budget !== undefined && user?.budget !== null ? user.budget.toString() : "");

  // GenAI Outputs
  const [aiDesc, setAiDesc] = useState("");
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [stagingStyle, setStagingStyle] = useState("Minimalist");
  const [stagingDesc, setStagingDesc] = useState("");
  const [stagingLoading, setStagingLoading] = useState(false);

  // Feedback State
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const data = await api.getRecommendations();
      setRecommendations(data.recommendations);
      
      // Auto-filter list based on user's profile demographic criteria
      const profileCity = user?.preferred_city || "";
      const profileType = user?.property_type || "";
      const profileBeds = user?.bedrooms || "";
      const profileBudget = user?.budget || "";
      
      const props = await api.getProperties({
        city: profileCity,
        property_type: profileType,
        bedrooms: profileBeds ? parseInt(profileBeds) : undefined,
        max_price: profileBudget ? parseFloat(profileBudget) : undefined,
        purpose: user?.purpose || "Buy"
      });

      const remapped = props.map((p) => {
        const existing = data.recommendations.find((r) => r.property.id === p.id);
        if (existing) return existing;
        return {
          property: p,
          match_score: 75.0,
          feature_importance: { budget_match: 30, city_match: 25, type_match: 15, bedroom_match: 20, amenity_match: 10 },
        };
      });
      
      remapped.sort((a, b) => b.match_score - a.match_score);
      
      if (remapped.length > 0) {
        setFilteredProps(remapped);
      } else {
        setFilteredProps(data.recommendations);
      }
    } catch (err) {
      console.error("Failed to load recommendations", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setCity(user.preferred_city || "");
      setPropType(user.property_type || "");
      setBedrooms(user.bedrooms !== undefined && user.bedrooms !== null ? user.bedrooms.toString() : "");
      setMaxPrice(user.budget !== undefined && user.budget !== null ? user.budget.toString() : "");
    }
  }, [user]);

  useEffect(() => {
    fetchRecommendations();
  }, [user]);

  const handleFilterSearch = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      // Query properties with exact parameters safely handling NaN
      const cleanBeds = bedrooms && !isNaN(parseInt(bedrooms)) ? parseInt(bedrooms) : undefined;
      const cleanBudget = maxPrice && !isNaN(parseFloat(maxPrice)) ? parseFloat(maxPrice) : undefined;
      
      const props = await api.getProperties({
        city,
        property_type: propType,
        bedrooms: cleanBeds,
        max_price: cleanBudget,
        purpose: user?.purpose || "Buy"
      });

      const remapped = props.map((p) => {
        const existing = recommendations.find((r) => r.property.id === p.id);
        if (existing) return existing;
        return {
          property: p,
          match_score: 72.5,
          feature_importance: { budget_match: 30, city_match: 25, type_match: 15, bedroom_match: 20, amenity_match: 10 },
        };
      });
      
      remapped.sort((a, b) => b.match_score - a.match_score);
      setFilteredProps(remapped);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Booking purchase states
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);

  const handleConfirmBooking = async () => {
    if (!selectedItem) return;
    setIsBookingLoading(true);
    setBookingError("");
    const isRent = user?.purpose?.toLowerCase() === "rent";
    try {
      let res;
      if (isRent) {
        res = await api.rentProperty(selectedItem.property.id);
      } else {
        res = await api.bookProperty(selectedItem.property.id);
      }
      
      const newStatus = isRent ? "RENTED" : "BOOKED";
      
      // Update selectedItem status locally
      setSelectedItem((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          property: {
            ...prev.property,
            status: newStatus,
          }
        };
      });

      // Update filteredProps status locally
      setFilteredProps((prev) => 
        prev.map((item) => {
          if (item.property.id === selectedItem.property.id) {
            return {
              ...item,
              property: {
                ...item.property,
                status: newStatus,
              }
            };
          }
          return item;
        })
      );
      
      setBookingMessage(isRent ? "Property rented successfully!" : "Property booked successfully!");
      setIsBookingSuccess(true);
      setShowBookingModal(false);
    } catch (err) {
      setBookingError(err.message || (isRent ? "Failed to rent listing." : "Failed to reserve listing."));
    } finally {
      setIsBookingLoading(false);
    }
  };

  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setAiDesc("");
    setStagingDesc("");
    setFeedbackSubmitted(false);
    setFeedbackComment("");
    setRating(5);
    setBookingMessage("");
    setIsBookingSuccess(false);
    setBookingError("");
  };

  const generateAIPitch = async () => {
    if (!selectedItem) return;
    setAiDescLoading(true);
    setAiDesc("");
    try {
      // Call endpoint that triggers gen_ai copy generator
      const res = await fetch(`http://localhost:8000/properties/${selectedItem.property.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      
      // Simulate personalized descriptor fetch
      const customerContext = {
        name: user.name,
        budget: user.budget,
        purpose: user.purpose
      };
      
      const pitchRes = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ message: `Explain why I should buy the property named '${selectedItem.property.title}'. Give me a personalized summary.` })
      });
      const pitchData = await pitchRes.json();
      setAiDesc(pitchData.reply);
    } catch (err) {
      setAiDesc("Failed to generate personalized copy. Local fallback: This luxury listing matches your budget profiles perfectly, offering a great investment value in a high-demand district.");
    } finally {
      setAiDescLoading(false);
    }
  };

  const generateStagingCopy = async () => {
    if (!selectedItem) return;
    setStagingLoading(true);
    setStagingDesc("");
    try {
      // Fetch simulated staging description using AI engine
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ message: `Generate virtual staging description for style: ${stagingStyle}` })
      });
      const data = await res.json();
      setStagingDesc(data.reply);
    } catch (err) {
      setStagingDesc("Failed to compile virtual staging details.");
    } finally {
      setStagingLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    try {
      await api.submitFeedback(selectedItem.property.id, rating, feedbackComment);
      setFeedbackSubmitted(true);
      // Trigger a reload of main parameters
      api.saveProperty(selectedItem.property.id);
    } catch (err) {
      alert("Error submitting feedback: " + err.message);
    }
  };

  return (
    <div className="max-w-6xl w-full mx-auto py-12 px-6 flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-mono text-neonCyan uppercase tracking-widest flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-neonCyan animate-spin" />
          Scikit-Learn Random Forest Engine
        </span>
        <h2 className="text-3xl font-extrabold text-gray-100">Recommended Properties</h2>
        <p className="text-gray-400 text-sm">
          Ranked by match compatibility with your target budget ({user.purpose === "Rent" ? `₹${(user.budget/1000).toFixed(0)}k/mo` : `₹${(user.budget/100000).toFixed(1)}L`}), BHK ({user.bedrooms} BHK), and area preferences.
        </p>
      </div>

      {/* Filter Sidebar */}
      <form onSubmit={handleFilterSearch} className="glass-panel p-6 rounded-2xl border border-white/5 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-gray-200 text-xs outline-none focus:border-neonCyan"
            placeholder="e.g. Bangalore"
          />
        </div>
        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Property Type</label>
          <select
            value={propType}
            onChange={(e) => setPropType(e.target.value)}
            className="w-full bg-[#0E0E22] border border-white/10 rounded-xl py-2 px-3 text-gray-200 text-xs outline-none focus:border-neonCyan"
          >
            <option value="">All Types</option>
            <option value="Apartment">Apartment</option>
            <option value="Villa">Villa</option>
            <option value="Plot">Plot</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Min Bedrooms</label>
          <input
            type="number"
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-gray-200 text-xs outline-none focus:border-neonCyan"
            placeholder="e.g. 2"
          />
        </div>
        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">
            {user?.purpose?.toLowerCase() === "rent" ? "Max Rent (INR)" : "Max Price (INR)"}
          </label>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-gray-200 text-xs outline-none focus:border-neonCyan"
            placeholder="e.g. 10000000"
          />
        </div>
        <button
          type="submit"
          className="py-2.5 bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 hover:scale-[1.02] transition-transform"
        >
          <Sliders className="w-3.5 h-3.5" />
          Filter Listings
        </button>
      </form>

      {/* Main Grid split */}
      {loading ? (
        <div className="w-full min-h-[300px] flex items-center justify-center">
          <span className="w-10 h-10 border-4 border-neonCyan border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Property Cards */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {filteredProps.length === 0 ? (
              <div className="glass-panel p-10 rounded-2xl border border-white/5 text-center text-gray-400">
                No matching listings found in database.
              </div>
            ) : (
              filteredProps.map((item) => (
                <div
                  key={item.property.id}
                  onClick={() => handleSelectItem(item)}
                  className={`glass-panel p-5 rounded-2xl cursor-pointer transition-all flex flex-col sm:flex-row gap-5 border ${
                    selectedItem?.property.id === item.property.id
                      ? "border-neonCyan shadow-neonCyan/10 bg-white/5 scale-[1.01]"
                      : "border-white/5 hover:border-white/20"
                  }`}
                >
                  <img
                    src={item.property.image_url || "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80"}
                    alt={item.property.title}
                    className="w-full sm:w-32 h-32 rounded-xl object-cover"
                  />
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-mono text-neonCyan bg-neonCyan/10 px-2 py-0.5 rounded-full font-bold">
                            {item.match_score}% Compatibility
                          </span>
                          {(() => {
                            const isRentProp = item.property.purpose?.toLowerCase() === "rent";
                            const displayStatus = item.property.status === "RENTED" || item.property.status === "BOOKED"
                              ? (isRentProp ? "RENTED" : "BOOKED")
                              : "AVAILABLE";
                            const isOccupied = displayStatus !== "AVAILABLE";
                            return (
                              <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                                isOccupied 
                                  ? "text-red-400 bg-red-400/10 border border-red-400/20" 
                                  : "text-green-400 bg-green-400/10 border border-green-400/20"
                              }`}>
                                {displayStatus}
                              </span>
                            );
                          })()}
                        </div>
                        {item.property.purpose?.toLowerCase() === "rent" ? (
                          <span className="text-sm font-extrabold text-neonTeal">
                            ₹{item.property.monthly_rent?.toLocaleString()}/mo
                          </span>
                        ) : item.property.purpose?.toLowerCase() === "investment" ? (
                          <span className="text-sm font-extrabold text-neonTeal flex flex-col items-end">
                            <span>₹{item.property?.price ? (item.property.price / 100000).toFixed(1) : "0.0"} Lakhs</span>
                            <span className="text-[10px] text-yellow-400 font-mono mt-0.5">{item.property.roi_percentage}% ROI</span>
                          </span>
                        ) : (
                          <span className="text-sm font-extrabold text-neonTeal">
                            ₹{item.property?.price ? (item.property.price / 100000).toFixed(1) : "0.0"} Lakhs
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-gray-100 text-md mt-2 line-clamp-1">{item.property.title}</h4>
                      <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-500" />
                        {item.property.location}, {item.property.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-500 font-mono mt-2 border-t border-white/5 pt-2">
                      <span>{item.property.bedrooms} BHK</span>
                      <span>•</span>
                      <span>{item.property.bathrooms} Baths</span>
                      <span>•</span>
                      <span>{item.property.area_sqft} sqft</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Details & AI Panel */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {selectedItem ? (
              <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-6 sticky top-24">
                {/* Header */}
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-gray-100 text-lg">{selectedItem.property.title}</h3>
                      {(() => {
                        const isRentProp = selectedItem.property.purpose?.toLowerCase() === "rent";
                        const displayStatus = selectedItem.property.status === "RENTED" || selectedItem.property.status === "BOOKED"
                          ? (isRentProp ? "RENTED" : "BOOKED")
                          : "AVAILABLE";
                        const isOccupied = displayStatus !== "AVAILABLE";
                        return (
                          <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                            isOccupied 
                              ? "text-red-400 bg-red-400/10 border border-red-400/20" 
                              : "text-green-400 bg-green-400/10 border border-green-400/20"
                          }`}>
                            {displayStatus}
                          </span>
                        );
                      })()}
                    </div>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-500" />
                      {selectedItem.property.location}, {selectedItem.property.city}
                    </p>
                  </div>
                  <button 
                    onClick={() => setSelectedItem(null)}
                    className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Booking Purchase / Rental Action Button */}
                <div className="border-b border-white/5 pb-4">
                  {selectedItem.property.purpose?.toLowerCase() === "rent" ? (
                    <button
                      onClick={() => {
                        setShowBookingModal(true);
                        setBookingError("");
                        setBookingMessage("");
                      }}
                      disabled={selectedItem.property?.status === "RENTED" || selectedItem.property?.status === "BOOKED" || isBookingSuccess}
                      className={`w-full py-3 rounded-xl text-xs font-bold font-mono transition-all flex items-center justify-center gap-2 ${
                        selectedItem.property?.status === "RENTED" || selectedItem.property?.status === "BOOKED" || isBookingSuccess
                          ? "bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5"
                          : "bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg hover:scale-[1.02] shadow-lg shadow-neonCyan/15 active:scale-95"
                      }`}
                    >
                      {selectedItem.property?.status === "RENTED" || selectedItem.property?.status === "BOOKED" || isBookingSuccess ? "⚠️ PROPERTY RENTED" : "🔑 RENT NOW"}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setShowBookingModal(true);
                        setBookingError("");
                        setBookingMessage("");
                      }}
                      disabled={selectedItem.property?.status === "BOOKED" || selectedItem.property?.status === "RENTED" || isBookingSuccess}
                      className={`w-full py-3 rounded-xl text-xs font-bold font-mono transition-all flex items-center justify-center gap-2 ${
                        selectedItem.property?.status === "BOOKED" || selectedItem.property?.status === "RENTED" || isBookingSuccess
                          ? "bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5"
                          : "bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg hover:scale-[1.02] shadow-lg shadow-neonCyan/15 active:scale-95"
                      }`}
                    >
                      {selectedItem.property?.status === "BOOKED" || selectedItem.property?.status === "RENTED" || isBookingSuccess ? "⚠️ PROPERTY BOOKED" : "💳 BUY NOW"}
                    </button>
                  )}
                  {bookingMessage && (
                    <p className="text-[10px] text-green-400 font-mono mt-2 text-center">
                      ✔ {bookingMessage}
                    </p>
                  )}
                </div>

                {/* Listing Specifications Grid */}
                {selectedItem.property.purpose?.toLowerCase() === "rent" ? (
                  <div className="grid grid-cols-4 gap-1 text-center text-[11px] font-mono py-3 bg-white/5 border border-white/5 rounded-2xl">
                    <div>
                      <span className="text-[9px] text-gray-500 uppercase block">Rent</span>
                      <span className="font-bold text-neonTeal">₹{selectedItem.property?.monthly_rent?.toLocaleString() || "0"}</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Deposit</span>
                      <span className="font-bold text-gray-200">₹{selectedItem.property?.advance_deposit?.toLocaleString() || "0"}</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Lease</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.lease_duration || 0} mos</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Size</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.area_sqft || 0} sqft</span>
                    </div>
                  </div>
                ) : selectedItem.property.purpose?.toLowerCase() === "investment" ? (
                  <div className="grid grid-cols-4 gap-1 text-center text-[11px] font-mono py-3 bg-white/5 border border-white/5 rounded-2xl">
                    <div>
                      <span className="text-[9px] text-gray-500 uppercase block">Price</span>
                      <span className="font-bold text-neonTeal">₹{selectedItem.property?.price ? (selectedItem.property.price / 100000).toFixed(1) : "0.0"}L</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Appreciation</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.expected_appreciation || 0}%/yr</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Yield</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.rental_yield || 0}%/yr</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">ROI</span>
                      <span className="font-bold text-yellow-400">{selectedItem.property?.roi_percentage || 0}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1 text-center text-[11px] font-mono py-3 bg-white/5 border border-white/5 rounded-2xl">
                    <div>
                      <span className="text-[9px] text-gray-500 uppercase block">Price</span>
                      <span className="font-bold text-neonTeal">₹{selectedItem.property?.price ? (selectedItem.property.price / 100000).toFixed(1) : "0.0"}L</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">BHK</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.bedrooms || 0} BHK</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Baths</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.bathrooms || 0} Baths</span>
                    </div>
                    <div className="border-l border-white/5">
                      <span className="text-[9px] text-gray-500 uppercase block">Size</span>
                      <span className="font-bold text-gray-200">{selectedItem.property?.area_sqft || 0} sqft</span>
                    </div>
                  </div>
                )}

                {/* Investment Score Indicator */}
                {selectedItem.property.purpose?.toLowerCase() === "investment" && (
                  <div className="p-4 rounded-xl bg-yellow-400/5 border border-yellow-400/20 flex flex-col gap-2">
                    <div className="flex justify-between text-xs font-mono text-yellow-400 font-bold">
                      <span>PROJECTED INVESTMENT SCORE</span>
                      <span>{selectedItem.property?.investment_score || 0}/100</span>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-yellow-400 h-full rounded-full transition-all duration-700" 
                        style={{ width: `${selectedItem.property?.investment_score || 0}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Score Explainer */}
                <div className="p-4 rounded-xl bg-neonCyan/5 border border-neonCyan/20 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs font-mono text-neonCyan font-bold">
                    <span>RF RECOMMENDATION DETAILS</span>
                    <span>{selectedItem.match_score}% Match</span>
                  </div>
                  
                  {/* Feature Bars */}
                  <div className="flex flex-col gap-2 mt-1">
                    {Object.entries(selectedItem.feature_importance).map(([key, val]) => (
                      <div key={key} className="text-xs">
                        <div className="flex justify-between text-gray-400 font-mono text-[10px] uppercase mb-1">
                          <span>{key.replace("_", " ")}</span>
                          <span>{val}%</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-neonCyan h-full rounded-full transition-all duration-700" 
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* GenAI Description Pitch */}
                <div className="flex flex-col gap-3">
                  <button
                    onClick={generateAIPitch}
                    disabled={aiDescLoading}
                    className="w-full py-2.5 bg-gradient-to-r from-neonCyan/20 to-neonTeal/20 hover:from-neonCyan/30 hover:to-neonTeal/30 border border-neonCyan/30 text-neonCyan text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    {aiDescLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Generate Personalized Description Pitch
                  </button>
                  {aiDesc && (
                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-300 leading-relaxed font-sans italic">
                      "{aiDesc}"
                    </div>
                  )}
                </div>

                {/* Virtual Staging */}
                <div className="border-t border-white/5 pt-4 flex flex-col gap-3">
                  <h4 className="text-xs font-mono text-gray-400 uppercase">Virtual Room Staging</h4>
                  <div className="flex gap-2">
                    <select
                      value={stagingStyle}
                      onChange={(e) => setStagingStyle(e.target.value)}
                      className="bg-[#0E0E22] border border-white/10 rounded-xl px-3 py-2 text-xs text-white flex-1"
                    >
                      <option value="Minimalist">Minimalist Style</option>
                      <option value="Modern">Modern Luxury</option>
                      <option value="Cozy">Cozy Warm</option>
                      <option value="Industrial">Industrial brick</option>
                    </select>
                    <button
                      onClick={generateStagingCopy}
                      disabled={stagingLoading}
                      className="px-4 py-2 bg-gradient-to-r from-neonPurple to-neonViolet text-white font-semibold rounded-xl text-xs flex items-center gap-1"
                    >
                      {stagingLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Image className="w-3.5 h-3.5" />}
                      Stage
                    </button>
                  </div>
                  {stagingDesc && (
                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-300 leading-relaxed font-sans font-medium">
                      🖼️ **{stagingStyle} View**: {stagingDesc}
                    </div>
                  )}
                </div>

                {/* Agent Card */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex flex-col gap-1.5 text-xs">
                  <span className="text-[10px] font-mono text-gray-500 uppercase">Property Broker</span>
                  <div className="font-bold text-gray-200">{selectedItem.property.agent_name}</div>
                  <div className="text-gray-400 font-mono">Contact: {selectedItem.property.agent_contact}</div>
                </div>

                {/* Feedback form */}
                <form onSubmit={handleFeedbackSubmit} className="border-t border-white/5 pt-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono text-gray-400 uppercase">Rate Listing Match</h4>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-0.5 text-yellow-500 hover:scale-110"
                        >
                          <Star className={`w-4 h-4 ${rating >= star ? "fill-yellow-500 text-yellow-500" : "text-gray-500"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Comment e.g. Price is too high..."
                      className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white flex-1 outline-none focus:border-neonCyan"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg font-bold rounded-xl text-xs"
                    >
                      Rate
                    </button>
                  </div>
                  {feedbackSubmitted && (
                    <span className="text-[10px] font-mono text-green-400 flex items-center gap-1">
                      ✔ Rating saved. Autonomous agents informed!
                    </span>
                  )}
                </form>
              </div>
            ) : (
              <div className="glass-panel p-10 rounded-3xl border border-white/5 text-center text-gray-400 text-sm flex flex-col items-center justify-center min-h-[300px]">
                <Award className="w-12 h-12 text-gray-600 mb-4" />
                Select a listing card to view Random Forest match scoring breakdown, test virtual staging aesthetics, and contact brokers.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Booking / Rental Confirmation Modal */}
      {showBookingModal && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel p-8 rounded-3xl border border-neonCyan/30 max-w-md w-full flex flex-col gap-6 relative shadow-2xl bg-[#090916]">
            {selectedItem.property.purpose?.toLowerCase() === "rent" ? (
              <>
                <h3 className="text-lg font-bold text-neonCyan font-mono flex items-center gap-2">
                  🔑 Confirm Property Rental
                </h3>
                
                <div className="flex flex-col gap-4 text-xs font-mono text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5">
                  <div>
                    <span className="text-gray-500 uppercase block text-[10px]">Property Name</span>
                    <span className="font-bold text-white text-sm">{selectedItem.property.title}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    <div>
                      <span className="text-gray-500 uppercase block text-[9px]">Monthly Rent</span>
                      <span className="font-bold text-neonTeal">₹{selectedItem.property?.monthly_rent?.toLocaleString() || "0"}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 uppercase block text-[9px]">Deposit</span>
                      <span className="font-bold text-yellow-400">₹{selectedItem.property?.advance_deposit?.toLocaleString() || "0"}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 uppercase block text-[9px]">Lease Term</span>
                      <span className="font-bold text-white">{selectedItem.property?.lease_duration || 0} mos</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Upon clicking confirm, this listing status will be updated to **RENTED** in the database, reserving the property lease under your ID (**{user.name}**).
                </p>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold text-neonCyan font-mono flex items-center gap-2">
                  💳 Confirm Property Booking
                </h3>
                
                <div className="flex flex-col gap-4 text-xs font-mono text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5">
                  <div>
                    <span className="text-gray-500 uppercase block text-[10px]">Property Name</span>
                    <span className="font-bold text-white text-sm">{selectedItem.property.title}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <span className="text-gray-500 uppercase block text-[10px]">Total Price</span>
                      <span className="font-bold text-neonTeal">₹{selectedItem.property?.price ? (selectedItem.property.price / 100000).toFixed(1) : "0.0"} Lakhs</span>
                    </div>
                    <div>
                      <span className="text-gray-500 uppercase block text-[10px]">Booking Amount (2%)</span>
                      <span className="font-bold text-yellow-400">₹{selectedItem.property?.price ? (selectedItem.property.price * 0.02 / 100000).toFixed(2) : "0.0"} Lakhs</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Upon clicking confirm, this listing status will be updated to **BOOKED** in the database, reserving the property under your ID (**{user.name}**).
                </p>
              </>
            )}

            {bookingError && (
              <p className="text-xs text-red-400 font-mono">
                Error: {bookingError}
              </p>
            )}

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setShowBookingModal(false);
                  setBookingError("");
                }}
                className="flex-1 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-gray-300 font-bold text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBooking}
                disabled={isBookingLoading}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-neonCyan to-neonTeal text-darkBg font-bold text-xs font-mono hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-1.5"
              >
                {isBookingLoading ? (
                  <span className="w-3.5 h-3.5 border-2 border-darkBg border-t-transparent rounded-full animate-spin" />
                ) : (
                  selectedItem.property.purpose?.toLowerCase() === "rent" ? "Confirm Rental" : "Confirm Booking"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
