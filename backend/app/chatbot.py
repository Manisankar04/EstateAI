import requests
import json
from typing import List, Dict, Any
from .config import settings
from .nlp_engine import analyze_query

# Fallback response generator in case Ollama is not running
def generate_heuristic_response(query: str, nlp_data: Dict[str, Any], customer: Dict[str, Any], db_properties: List[Dict[str, Any]] = None) -> str:
    query_lower = query.lower()
    intent = nlp_data["intent"]
    entities = nlp_data["entities"]
    name = customer.get("name", "Valued Client")
    budget = customer.get("budget", 5000000.0)
    city = customer.get("preferred_city", "your city")
    
    greeting = f"### Hello {name}! 🤖 *EstateAI Intelligent Assistant here.*\n\n"
    
    if intent == "LOAN_QUERY":
        # Formulate loan math and guide
        calc_budget = entities["budget"] or budget
        downpayment = calc_budget * 0.20
        loan_amt = calc_budget * 0.80
        # Simple EMI logic (8.5% interest rate, 20 year tenure)
        r = 8.5 / (12 * 100)
        n = 20 * 12
        emi = loan_amt * r * ((1 + r)**n) / (((1 + r)**n) - 1)
        
        return greeting + (
            f"Regarding your inquiry about financing for a property around **{calc_budget/100000:.1f} Lakhs**:\n\n"
            f"1. **Downpayment**: Typically, you need to pay 20%, which is **{downpayment/100000:.1f} Lakhs**.\n"
            f"2. **Loan Amount**: A bank can fund up to 80% (**{loan_amt/100000:.1f} Lakhs**).\n"
            f"3. **Estimated Interest Rate**: Currently averaging **8.5% p.a.**\n"
            f"4. **Monthly EMI Estimation**: Approximately **₹{emi:,.0f} per month** (for a 20-year tenure).\n\n"
            f"**Key Documents Required for Loan Approval:**\n"
            f"- Proof of Identity & Residence\n"
            f"- Last 3 months Salary Slips & Form 16\n"
            f"- Last 6 months Bank Account Statements\n"
            f"- Property RERA registration certificate & title deeds.\n\n"
            f"*Would you like me to connect you with one of our banking agents?*"
        )
        
    elif intent == "BUYING_PROCESS":
        return greeting + (
            f"Here is a step-by-step overview of the home purchasing process in **{city}**:\n\n"
            f"1. **Pre-Approval & Planning**: Evaluate your credit and get loan pre-approval (Target budget: **{budget/100000:.1f} Lakhs**).\n"
            f"2. **Site Selection**: Filter listings by location and size. (We recommend focusing on {customer.get('preferred_area', 'central areas')}).\n"
            f"3. **Due Diligence**: Verify RERA registration and ensure the title deed is clear of encumbrances.\n"
            f"4. **Sale Agreement**: Sign a legal agreement and pay a booking advance of 10%.\n"
            f"5. **Registration & Stamp Duty**: Pay the government stamp duty (typically 5-7%) and register the sale deed.\n"
            f"6. **Possession**: Handover of keys, verifying fitments and utility meters.\n\n"
            f"*I can help draft a checklist of items to verify before booking! Let me know if you need one.*"
        )
        
    elif intent == "SEARCH_PROPERTY":
        # Check if a specific city was mentioned in the query or extracted by entities
        search_city = entities["location"]
        if not search_city:
            # Fallback scan query text for city names
            for c_name in ["chennai", "coimbatore", "madurai", "trichy", "salem", "vellore", "tirunelveli", "erode", "bangalore", "mumbai", "pune", "hyderabad", "delhi"]:
                if c_name in query_lower:
                    search_city = c_name.title()
                    break
        
        has_price_filter = entities["budget"] is not None
        has_bhk_filter = entities["bedrooms"] is not None
        
        req_bhk = entities["bedrooms"] or customer.get("bedrooms", 2)
        req_budget = entities["budget"] or budget
        
        matches = []
        if db_properties:
            for p in db_properties:
                # Filter by city if specified
                if search_city and p["city"].lower() != search_city.lower():
                    continue
                # Filter by budget if specified in query, else check against profile budget
                if has_price_filter and p["price"] > req_budget * 1.1:
                    continue
                # Filter by BHK if specified in query
                if has_bhk_filter and p["bedrooms"] != req_bhk:
                    continue
                matches.append(p)
                    
        if matches:
            city_header = f" in **{search_city}**" if search_city else ""
            filter_header = ""
            if has_bhk_filter or has_price_filter:
                filter_header = f" matching {req_bhk if has_bhk_filter else ''} BHK under {req_budget/100005:.0f}L"
            
            response = greeting + f"I found some listings{city_header}{filter_header}:\n\n"
            for p in matches[:3]:
                response += (
                    f"🏠 **{p['title']}** in {p['location']}, {p['city']}\n"
                    f"- Price: **₹{p['price']/100000:.1f} Lakhs** | Area: {p['area_sqft']} sqft\n"
                    f"- Details: {p['bedrooms']} BHK, {p['bathrooms']} Baths | Nearby: {p['nearby_schools'] or 'Schools'} & {p['nearby_hospitals'] or 'Hospitals'}\n"
                    f"- *Agent*: {p['agent_name']} ({p['agent_contact']})\n\n"
                )
            return response
        else:
            loc_name = search_city or city
            return greeting + (
                f"I parsed your search request for properties in **{loc_name}**.\n\n"
                f"Currently, we don't have exact active listings matching these specific parameters in **{loc_name}**, "
                f"but we have close alternatives starting at ₹45 Lakhs. I have logged this preference, and our Perception Agent will "
                f"notify you as soon as a new property in **{loc_name}** is listed!"
            )
            
    else:
        # General response
        return greeting + (
            f"I am your EstateAI Assistant, here to guide you. Based on your profile, you are seeking an "
            f"**{customer.get('property_type', 'Apartment')}** in **{city}** with a budget of **{budget/100000:.1f} Lakhs**.\n\n"
            f"**You can ask me questions like:**\n"
            f"- *'What is the interest rate on home loans?'*\n"
            f"- *'Explain the buying steps'* or *'Check budget under 60 lakhs'* \n"
            f"- *'Do you have any 3BHK near a hospital?'*\n\n"
            f"How can I assist your property search today?"
        )

def generate_chat_response(query: str, nlp_data: Dict[str, Any], customer: Dict[str, Any], db_properties: List[Dict[str, Any]] = None) -> str:
    """
    Generate chatbot response using local Ollama model (Gemma-2b).
    Falls back to a structured rule-generator if Ollama is offline.
    """
    name = customer.get("name", "Valued Client")
    budget = customer.get("budget", 5000000)
    city = customer.get("preferred_city", "")
    area = customer.get("preferred_area", "")
    p_type = customer.get("property_type", "Apartment")
    beds = customer.get("bedrooms", 2)
    purpose = customer.get("purpose", "Buy")
    
    prompt = (
        f"You are EstateAI Assistant, an advanced real estate AI broker. "
        f"Customer Context:\n"
        f"- Name: {name}\n"
        f"- Budget: ₹{budget:,.0f}\n"
        f"- Preferred Location: {area}, {city}\n"
        f"- Property Type: {p_type}\n"
        f"- Bedrooms: {beds} BHK\n"
        f"- Intent: {purpose}\n\n"
        f"NLP Analysis of their message: {nlp_data}\n\n"
        f"User Query: \"{query}\"\n\n"
        f"Please write a helpful, personalized response. If recommending properties, look at their budget and bedrooms. "
        f"Answer in clean markdown. Keep it concise (under 200 words). Go:"
    )
    
    payload = {
        "model": settings.OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False
    }
    
    headers = {"Content-Type": "application/json"}
    
    try:
        response = requests.post(
            f"{settings.OLLAMA_HOST}/api/generate",
            data=json.dumps(payload),
            headers=headers,
            timeout=8.0 # Don't block requests indefinitely
        )
        if response.status_code == 200:
            result = response.json()
            return result.get("response", "").strip()
        else:
            return generate_heuristic_response(query, nlp_data, customer, db_properties)
    except Exception:
        # Fall back to heuristic rule generator if Ollama is offline/error
        return generate_heuristic_response(query, nlp_data, customer, db_properties)
