import requests
import json
import random
from typing import Dict, Any, List
from datetime import datetime, timedelta
from .config import settings

def generate_personalized_desc(property_title: str, property_desc: str, price: float, customer: Dict[str, Any]) -> str:
    """
    Generate a personalized copy for a property listing emphasizing features matching customer preferences.
    """
    name = customer.get("name", "buyer")
    purpose = customer.get("purpose", "Buy").lower()
    budget = customer.get("budget", 5000000)
    
    prompt = (
        f"Generate a short, persuasive, and highly personalized property sales description for customer: {name} (seeking to {purpose} with budget {budget}).\n"
        f"Property Title: {property_title}\n"
        f"Original Description: {property_desc}\n"
        f"Price: ₹{price:,.0f}\n\n"
        f"Write a 3-sentence description addressing them directly. Emphasize why it fits their budget and lifestyle. Go:"
    )
    
    try:
        response = requests.post(
            f"{settings.OLLAMA_HOST}/api/generate",
            data=json.dumps({"model": settings.OLLAMA_MODEL, "prompt": prompt, "stream": False}),
            headers={"Content-Type": "application/json"},
            timeout=5.0
        )
        if response.status_code == 200:
            return response.json().get("response", "").strip()
    except Exception:
        pass
        
    # Heuristic Fallback
    price_status = "comfortably under your budget" if price <= budget else "a premium choice worth investing in"
    purpose_verb = "rent" if purpose == "rent" else "purchase"
    return (
        f"Hi {name}, we selected this property just for you! This gorgeous {property_title} is priced at ₹{price/100000:.1f} Lakhs, "
        f"making it {price_status}. It is fully configured to support your goal to {purpose_verb} a home, offering high comfort "
        f"and key features that match your preferences perfectly."
    )

def generate_promotional_message(property_title: str, price: float, customer: Dict[str, Any]) -> str:
    """
    Generate email/SMS copy to follow up with an inactive user.
    """
    name = customer.get("name", "Client")
    
    prompt = (
        f"Write a short, engaging 2-sentence marketing SMS/email to customer {name} for property: {property_title} (Price: ₹{price:,.0f}).\n"
        f"Make it sound exciting but professional. Prompt them to schedule a virtual tour. Go:"
    )
    
    try:
        response = requests.post(
            f"{settings.OLLAMA_HOST}/api/generate",
            data=json.dumps({"model": settings.OLLAMA_MODEL, "prompt": prompt, "stream": False}),
            headers={"Content-Type": "application/json"},
            timeout=5.0
        )
        if response.status_code == 200:
            return response.json().get("response", "").strip()
    except Exception:
        pass
        
    # Heuristic Fallback
    return (
        f"Hi {name}! 🌟 A new listing just hit the market in your preferred zone: '{property_title}' at ₹{price/100000:.1f} Lakhs. "
        f"It matches your bedrooms & budget requirements perfectly. Let us know if you want to book a physical tour this weekend!"
    )

def generate_virtual_staging(style: str) -> str:
    """
    Generate a description of virtual staging for a room (e.g. Minimalist, Modern, Cozy, Industrial).
    """
    prompt = (
        f"Write a creative 2-sentence description of a living room virtually staged in a '{style}' aesthetic.\n"
        f"Focus on the furniture, color scheme, and lighting. Go:"
    )
    
    try:
        response = requests.post(
            f"{settings.OLLAMA_HOST}/api/generate",
            data=json.dumps({"model": settings.OLLAMA_MODEL, "prompt": prompt, "stream": False}),
            headers={"Content-Type": "application/json"},
            timeout=5.0
        )
        if response.status_code == 200:
            return response.json().get("response", "").strip()
    except Exception:
        pass
        
    # Heuristic Fallbacks
    staging_styles = {
        "minimalist": "The space is styled with low-profile beige linen sectionals, a solid oak coffee table, and clean white walls. Large green fiddle-leaf figs and warm recessed lights create an airy, tranquil atmosphere.",
        "modern": "Featuring sleek leather furniture, monochrome art pieces, and polished marble flooring. Embedded smart LED tracks outline the ceiling, creating an ultra-premium, futuristic vibe.",
        "cozy": "Staged with plush velvet couches, a hand-knitted wool throw, and a rustic stone fireplace. Amber lights and soft bookshelves fill the corners, making it the perfect family sanctuary.",
        "industrial": "Highlights exposed red brick walls, black iron bookshelves, and concrete flooring. Distressed brown leather armchairs and Edison bulb chandeliers add a rugged, artistic character to the room."
    }
    return staging_styles.get(style.lower(), staging_styles["minimalist"])

def simulate_synthetic_customer_journey(customer_id: int) -> List[Dict[str, Any]]:
    """
    Generate synthetic customer behavior records representing views, saves, and chatbot clicks.
    """
    journey = []
    base_time = datetime.utcnow() - timedelta(days=5)
    
    # Types: view, save, chat, revisit
    event_types = ["view", "view", "chat", "save", "revisit"]
    
    for idx, e_type in enumerate(event_types):
        timestamp = base_time + timedelta(days=idx, hours=random.randint(1, 10))
        details = ""
        if e_type == "view":
            details = f"Viewed property details"
        elif e_type == "save":
            details = "Added property to saved wishlist"
        elif e_type == "chat":
            details = "Asked chatbot: 'Is there a school nearby and what are interest rates?'"
        elif e_type == "revisit":
            details = "Revisited saved listing details page"
            
        journey.append({
            "customer_id": customer_id,
            "interaction_type": e_type,
            "details": details,
            "timestamp": timestamp
        })
        
    return journey
