const API_URL = "http://localhost:8000";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  // Auth
  async signup(data) {
    const res = await fetch(`${API_URL}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Signup failed");
    return res.json();
  },

  async login(data) {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Login failed");
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_URL}/me`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch user profile");
    return res.json();
  },

  async updatePreferences(data) {
    const res = await fetch(`${API_URL}/me/preferences`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update preferences");
    return res.json();
  },

  // Properties
  async getProperties(filters = {}) {
    const params = new URLSearchParams();
    if (filters.city) params.append("city", filters.city);
    if (filters.bedrooms) params.append("bedrooms", filters.bedrooms);
    if (filters.max_price) params.append("max_price", filters.max_price);
    if (filters.property_type) params.append("property_type", filters.property_type);
    if (filters.purpose) params.append("purpose", filters.purpose);

    const res = await fetch(`${API_URL}/properties?${params.toString()}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch properties");
    return res.json();
  },

  async getProperty(id) {
    const res = await fetch(`${API_URL}/properties/${id}`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch property details");
    return res.json();
  },

  async saveProperty(id) {
    const res = await fetch(`${API_URL}/properties/${id}/save`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to save property");
    return res.json();
  },

  async bookProperty(id) {
    const res = await fetch(`${API_URL}/properties/${id}/book`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Failed to book property");
    return res.json();
  },

  async rentProperty(id) {
    const res = await fetch(`${API_URL}/properties/${id}/rent`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Failed to rent property");
    return res.json();
  },

  // Recommendations
  async getRecommendations() {
    const res = await fetch(`${API_URL}/recommend`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to compile recommendations");
    return res.json();
  },

  // Chat
  async sendMessage(message) {
    const res = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error("Failed to send chat message");
    return res.json();
  },

  async getChatHistory() {
    const res = await fetch(`${API_URL}/chat/history`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to load chat history");
    return res.json();
  },

  async getAgentLogs() {
    const res = await fetch(`${API_URL}/agent/logs`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to load agent logs");
    return res.json();
  },

  // Feedback
  async submitFeedback(propertyId, rating, comment) {
    const res = await fetch(`${API_URL}/feedback`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ property_id: propertyId, rating, comment }),
    });
    if (!res.ok) throw new Error("Failed to submit feedback");
    return res.json();
  },

  // Admin
  async getAnalytics() {
    const res = await fetch(`${API_URL}/analytics`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch analytics");
    return res.json();
  },

  async getAdminCustomers() {
    const res = await fetch(`${API_URL}/admin/customers`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch customer directories");
    return res.json();
  },

  async simulateCustomerJourney(customerId) {
    const res = await fetch(`${API_URL}/admin/customers/${customerId}/simulate`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to run customer simulation");
    return res.json();
  },
};
