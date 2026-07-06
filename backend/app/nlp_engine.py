import spacy
import re
from typing import Dict, Any, List

nlp = None

def get_spacy_nlp():
    global nlp
    if nlp is not None:
        return nlp
        
    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        # Auto-download if model is missing
        from spacy.cli import download
        try:
            download("en_core_web_sm")
            nlp = spacy.load("en_core_web_sm")
        except Exception:
            # Safe mock fallback in case of connection errors
            class MockDoc:
                def __init__(self, text):
                    self.text = text
                    self.ents = []
                def __iter__(self):
                    return iter([MockToken(w) for w in self.text.split()])
            class MockToken:
                def __init__(self, text):
                    self.text = text
                    self.pos_ = "NOUN"
                    self.lemma_ = text.lower()
            class MockNLP:
                def __call__(self, text):
                    return MockDoc(text)
            nlp = MockNLP()
            
    return nlp

def parse_price(value_str: str, unit_str: str) -> float:
    """Helper to convert textual prices like '60 lakhs' or '1.5 cr' to numbers."""
    try:
        val = float(value_str)
        unit = (unit_str or "").lower().strip()
        if "lakh" in unit:
            return val * 100000.0
        elif "cr" in unit or "crore" in unit:
            return val * 10000000.0
        elif "million" in unit or "m" == unit:
            return val * 1000000.0
        elif "k" == unit or "thousand" in unit:
            return val * 1000.0
        # If no units but a big number like 6000000, keep it, otherwise assume lakhs if val is small e.g. "60"
        if val < 5000:
            return val * 100000.0  # Assume lakhs for real estate under 5000 in local currency context
        return val
    except ValueError:
        return 0.0

def analyze_query(query: str) -> Dict[str, Any]:
    """
    Main NLP pipeline function. Returns:
    - intent: SEARCH_PROPERTY, LOAN_QUERY, BUYING_PROCESS, GENERAL
    - sentiment: Positive, Neutral, Negative
    - entities: Dict[str, Any] (budget, bedrooms, location, nearby_amenities)
    - keywords: List[str]
    """
    doc = get_spacy_nlp()(query)
    
    # 1. Intent Classification
    query_lower = query.lower()
    intent = "GENERAL"
    if any(w in query_lower for w in ["loan", "interest", "mortgage", "finance", "emi", "bank", "downpayment"]):
        intent = "LOAN_QUERY"
    elif any(w in query_lower for w in ["how to buy", "buying process", "registration", "steps", "agreement", "brokerage", "fees", "tax"]):
        intent = "BUYING_PROCESS"
    elif any(w in query_lower for w in ["search", "properties", "property", "find", "show", "listings", "listing", "bhk", "room", "price", "budget", "lakh", "cr", "villa", "apartment", "plot", "rent", "buy", "investment", "near", "house", "chennai", "coimbatore", "madurai", "trichy", "salem", "vellore", "tirunelveli", "erode", "bangalore", "mumbai", "pune", "hyderabad", "delhi"]):
        intent = "SEARCH_PROPERTY"
        
    # 2. Entity Extraction using Regex + spaCy NER
    entities = {
        "budget": None,
        "bedrooms": None,
        "location": None,
        "nearby_requirements": []
    }
    
    # Extract BHK/Bedrooms
    bhk_match = re.search(r"(\d+)\s*(?:bhk|bedroom|bed|room)", query_lower)
    if bhk_match:
        entities["bedrooms"] = int(bhk_match.group(1))
        
    # Extract Budget (e.g. "under 60 lakhs", "budget 1.5 crore", "5000000")
    budget_match = re.search(r"(?:under|below|less than|budget of|around|approx)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|cr|crore|crores|million|m|k)?", query_lower)
    if budget_match:
        val_str = budget_match.group(1)
        unit_str = budget_match.group(2)
        # Verify it wasn't just matching the BHK number
        if not (bhk_match and val_str == bhk_match.group(1) and not unit_str):
            parsed_budget = parse_price(val_str, unit_str)
            if parsed_budget > 0:
                entities["budget"] = parsed_budget

    # Extract location (using spaCy NER or fallback capitalized words)
    locations = []
    # If using real spaCy
    if hasattr(doc, "ents"):
        for ent in doc.ents:
            if ent.label_ in ["GPE", "LOC", "FAC"]:
                locations.append(ent.text)
                
    # Regex fallback for capitalized words following "in" or "at" or "near"
    loc_match = re.findall(r"(?:in|at|near|around)\s+([A-Z][a-zA-Z\s]+)", query)
    if loc_match:
        for loc in loc_match:
            loc_cleaned = loc.split(" ")[0].strip() # Take first capitalized word
            if loc_cleaned and loc_cleaned not in locations and loc_cleaned.lower() not in ["the", "this", "my"]:
                locations.append(loc_cleaned)
                
    if locations:
        entities["location"] = locations[0]
        
    # Extract proximity items (schools/hospitals/metro)
    if "school" in query_lower or "college" in query_lower or "education" in query_lower:
        entities["nearby_requirements"].append("school")
    if "hospital" in query_lower or "clinic" in query_lower or "doctor" in query_lower or "medical" in query_lower:
        entities["nearby_requirements"].append("hospital")
    if "metro" in query_lower or "train" in query_lower or "station" in query_lower or "bus" in query_lower:
        entities["nearby_requirements"].append("metro")
    if "park" in query_lower or "garden" in query_lower or "lake" in query_lower:
        entities["nearby_requirements"].append("park")

    # 3. Sentiment Analysis (lexicon counts)
    pos_words = ["need", "want", "love", "like", "great", "perfect", "good", "happy", "interested", "dream"]
    neg_words = ["bad", "expensive", "hate", "issue", "no", "not", "dislike", "expensive", "avoid", "chose"]
    
    pos_count = sum(1 for w in pos_words if w in query_lower)
    neg_count = sum(1 for w in neg_words if w in query_lower)
    
    if pos_count > neg_count:
        sentiment = "Positive"
    elif neg_count > pos_count:
        sentiment = "Negative"
    else:
        sentiment = "Neutral"
        
    # 4. Keyword Extraction (Nouns, Verbs, Adjectives)
    keywords = []
    for token in doc:
        if token.pos_ in ["NOUN", "PROPN", "ADJ", "VERB"] and len(token.lemma_) > 2:
            lemma = token.lemma_.lower()
            if lemma not in keywords and lemma not in ["need", "want", "like", "look", "search"]:
                keywords.append(lemma)
                
    return {
        "intent": intent,
        "sentiment": sentiment,
        "entities": entities,
        "keywords": keywords[:6] # Cap keywords
    }
