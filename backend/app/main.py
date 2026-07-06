from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime
import json

from .database import engine, Base, get_db
from .config import settings
from . import models, schemas, auth, ml_engine, dl_engine, nlp_engine, chatbot, gen_ai, agents, analytics

# Initialize database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.PROJECT_NAME)

# Configure CORS for premium React frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ML models
ml_engine.train_rf_recommender()
dl_engine.get_or_train_dl_model()

@app.post("/signup", response_model=schemas.CustomerResponse)
def signup(customer: schemas.CustomerSignup, db: Session = Depends(get_db)):
    # Check if username or email exists
    db_user = db.query(models.Customer).filter(
        (models.Customer.username == customer.username) | 
        (models.Customer.email == customer.email)
    ).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or Email already registered"
        )
        
    hashed_pwd = auth.get_password_hash(customer.password)
    new_customer = models.Customer(
        username=customer.username,
        email=customer.email,
        password_hash=hashed_pwd,
        name=customer.name,
        age=customer.age,
        income=customer.income,
        budget=customer.budget,
        preferred_city=customer.preferred_city,
        preferred_area=customer.preferred_area,
        property_type=customer.property_type,
        bedrooms=customer.bedrooms,
        amenities_required=customer.amenities_required,
        purpose=customer.purpose
    )
    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)
    
    # Pre-populate synthetic behavior for this new customer to train LSTM
    journey = gen_ai.simulate_synthetic_customer_journey(new_customer.id)
    for step in journey:
        db.add(models.Interaction(
            customer_id=step["customer_id"],
            interaction_type=step["interaction_type"],
            details=step["details"],
            timestamp=step["timestamp"]
        ))
    db.commit()
    
    # Trigger first agentic cycle to welcome the customer
    agents.run_agent_loop_for_customer(new_customer.id, db)
    
    return new_customer

@app.post("/login", response_model=schemas.Token)
def login(login_data: schemas.CustomerLogin, db: Session = Depends(get_db)):
    user = db.query(models.Customer).filter(models.Customer.username == login_data.username).first()
    if not user or not auth.verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/me", response_model=schemas.CustomerResponse)
def get_me(current_user: models.Customer = Depends(auth.get_current_user)):
    return current_user

@app.put("/me/preferences", response_model=schemas.CustomerResponse)
def update_preferences(prefs: schemas.CustomerPreferencesUpdate, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    for field, val in prefs.model_dump(exclude_unset=True).items():
        setattr(current_user, field, val)
    db.commit()
    db.refresh(current_user)
    
    # Re-run agent cycle to update planners based on new preferences
    agents.run_agent_loop_for_customer(current_user.id, db)
    return current_user

@app.get("/properties", response_model=List[schemas.PropertyResponse])
def get_properties(
    city: Optional[str] = None,
    bedrooms: Optional[int] = None,
    max_price: Optional[float] = None,
    property_type: Optional[str] = None,
    purpose: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Property)
    if city:
        query = query.filter(models.Property.city.ilike(f"%{city}%"))
    if bedrooms:
        # Match minimum bedrooms requirement
        query = query.filter(models.Property.bedrooms >= bedrooms)
    if property_type:
        query = query.filter(models.Property.property_type.ilike(f"%{property_type}%"))
    if purpose:
        query = query.filter(models.Property.purpose.ilike(f"%{purpose}%"))
        
    all_properties = query.all()
    if not all_properties:
        return []
        
    if max_price:
        is_rent = purpose and purpose.lower() == "rent"
        def get_price(p):
            return p.monthly_rent if (is_rent and p.monthly_rent is not None) else p.price

        # Priority 1: Exact matches under or equal to budget
        priority_1 = [p for p in all_properties if get_price(p) <= max_price]
        if priority_1:
            priority_1.sort(key=lambda x: abs(get_price(x) - max_price))
            return priority_1[:10]
            
        # Priority 2: Fallback matches within +15% range
        priority_2 = [p for p in all_properties if get_price(p) <= max_price * 1.15]
        if priority_2:
            priority_2.sort(key=lambda x: abs(get_price(x) - max_price))
            return priority_2[:10]
            
        # If nothing matches, sort all and return closest ones
        all_properties.sort(key=lambda x: abs(get_price(x) - max_price))
        return all_properties[:10]
        
    return all_properties

@app.get("/properties/{property_id}", response_model=schemas.PropertyResponse)
def get_property(property_id: int, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
        
    # Perception Agent logs user viewing property detail
    db.add(models.Interaction(
        customer_id=current_user.id,
        property_id=property_id,
        interaction_type="view",
        details=f"Viewed property: {prop.title}"
    ))
    db.commit()
    
    # Run Agent Loop
    agents.run_agent_loop_for_customer(current_user.id, db)
    
    return prop

@app.post("/properties/{property_id}/save", response_model=Dict[str, str])
def save_property(property_id: int, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
        
    # Check if already saved
    existing = db.query(models.Interaction).filter(
        models.Interaction.customer_id == current_user.id,
        models.Interaction.property_id == property_id,
        models.Interaction.interaction_type == "save"
    ).first()
    
    if existing:
        return {"message": "Property already saved"}
        
    db.add(models.Interaction(
        customer_id=current_user.id,
        property_id=property_id,
        interaction_type="save",
        details=f"Saved property: {prop.title}"
    ))
    db.commit()
    
    # Trigger agents to reason about the saved listing (starts planner/action)
    agents.run_agent_loop_for_customer(current_user.id, db)
    
    return {"message": "Property saved successfully"}

@app.post("/properties/{property_id}/book")
def book_property(property_id: int, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
        
    if prop.status == "BOOKED":
        raise HTTPException(status_code=400, detail="Property is already booked")
        
    prop.status = "BOOKED"
    prop.booked_by_id = current_user.id
    prop.booked_at = datetime.utcnow()
    
    # Add booking log interaction
    db.add(models.Interaction(
        customer_id=current_user.id,
        property_id=property_id,
        interaction_type="view",
        details=f"Booked property: {prop.title}"
    ))
    db.commit()
    db.refresh(prop)
    
    # Trigger agent cycle to analyze intent changes
    agents.run_agent_loop_for_customer(current_user.id, db)
    
    return {"message": "Property booked successfully", "property": prop}

@app.post("/properties/{property_id}/rent")
def rent_property(property_id: int, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
        
    if prop.status in ["BOOKED", "RENTED"]:
        raise HTTPException(status_code=400, detail="Property is already occupied/rented/booked")
        
    prop.status = "RENTED"
    prop.booked_by_id = current_user.id
    prop.booked_at = datetime.utcnow()
    
    # Add renting log interaction
    db.add(models.Interaction(
        customer_id=current_user.id,
        property_id=property_id,
        interaction_type="view",
        details=f"Rented property: {prop.title}"
    ))
    db.commit()
    db.refresh(prop)
    
    # Trigger agent cycle to analyze intent changes
    agents.run_agent_loop_for_customer(current_user.id, db)
    
    return {"message": "Property rented successfully", "property": prop}

@app.post("/recommend")
def recommend_properties(current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    """
    Recommend properties for the logged-in customer using the ML Random Forest model.
    Returns:
    - List of recommended properties with match_score % and feature importances
    - Customer segment cluster name
    - LSTM predictions: purchase intent, churn probability, next property category
    """
    query = db.query(models.Property)
    if current_user.purpose:
        query = query.filter(models.Property.purpose.ilike(f"%{current_user.purpose}%"))
    properties = query.all()
    if not properties:
        return {"recommendations": [], "segment": "N/A", "behavior": {}}
        
    recommendations_list = []
    
    for p in properties:
        match_score, importances = ml_engine.predict_match_score(current_user, p)
        recommendations_list.append({
            "property": p,
            "match_score": match_score,
            "feature_importance": importances
        })
        
    # Rank recommendations by score
    recommendations_list.sort(key=lambda x: x["match_score"], reverse=True)
    
    # Get current user interactions
    user_interactions = db.query(models.Interaction).filter(models.Interaction.customer_id == current_user.id).all()
    behavior_prediction = dl_engine.predict_customer_behavior(user_interactions, current_user.budget or 5000000.0)
    
    # Find user segment
    all_users = db.query(models.Customer).all()
    segments = ml_engine.segment_customers(all_users)
    user_segment = next((s["cluster_name"] for s in segments if s["customer_id"] == current_user.id), "Affluent Home-Seekers")
    
    # Cache top 3 recommendations in database
    for item in recommendations_list[:3]:
        # Delete old recommendation cache to prevent bloating
        db.query(models.Recommendation).filter(
            models.Recommendation.customer_id == current_user.id,
            models.Recommendation.property_id == item["property"].id,
            models.Recommendation.recommendation_type == "ML"
        ).delete()
        
        db.add(models.Recommendation(
            customer_id=current_user.id,
            property_id=item["property"].id,
            match_score=item["match_score"],
            recommendation_type="ML"
        ))
    db.commit()
    
    return {
        "recommendations": recommendations_list[:10],  # Return top 10 matches
        "segment": user_segment,
        "behavior": behavior_prediction
    }

@app.post("/chat")
def chatbot_interaction(payload: schemas.ChatMessageCreate, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    """
    Chat endpoint. Parses query with spaCy, calls Gemma-2b Ollama (with fallback),
    logs conversations, and triggers the Agentic AI loop.
    """
    query = payload.message
    
    # 1. NLP Query analysis
    nlp_analysis = nlp_engine.analyze_query(query)
    
    # Load properties to search if NLP is property related
    all_properties = db.query(models.Property).all()
    prop_dicts = [
        {
            "id": p.id,
            "title": p.title,
            "price": p.price,
            "location": p.location,
            "city": p.city,
            "bedrooms": p.bedrooms,
            "bathrooms": p.bathrooms,
            "area_sqft": p.area_sqft,
            "nearby_schools": p.nearby_schools,
            "nearby_hospitals": p.nearby_hospitals,
            "agent_name": p.agent_name,
            "agent_contact": p.agent_contact
        } for p in all_properties
    ]
    
    # 2. Get customer context dictionary
    c_dict = {
        "name": current_user.name,
        "budget": current_user.budget,
        "purpose": current_user.purpose,
        "preferred_city": current_user.preferred_city,
        "preferred_area": current_user.preferred_area,
        "bedrooms": current_user.bedrooms,
        "property_type": current_user.property_type
    }
    
    # 3. Generate response using Ollama / Heuristics
    bot_response = chatbot.generate_chat_response(query, nlp_analysis, c_dict, prop_dicts)
    
    # 4. Save messages in Database
    user_msg = models.Conversation(
        customer_id=current_user.id,
        sender="user",
        message=query,
        intent=nlp_analysis["intent"],
        sentiment=nlp_analysis["sentiment"],
        entities=json.dumps(nlp_analysis["entities"])
    )
    db.add(user_msg)
    
    bot_msg = models.Conversation(
        customer_id=current_user.id,
        sender="bot",
        message=bot_response
    )
    db.add(bot_msg)
    
    # Log the interaction
    db.add(models.Interaction(
        customer_id=current_user.id,
        interaction_type="chat",
        details=f"Query: '{query[:40]}...' | Intent: {nlp_analysis['intent']}"
    ))
    db.commit()
    
    # 5. Trigger Agentic loop to analyze conversation
    agents.run_agent_loop_for_customer(current_user.id, db)
    
    return {
        "reply": bot_response,
        "nlp": nlp_analysis
    }

@app.get("/chat/history", response_model=List[schemas.ChatMessageResponse])
def get_chat_history(current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Conversation).filter(
        models.Conversation.customer_id == current_user.id
    ).order_by(models.Conversation.timestamp.asc()).all()

@app.post("/feedback")
def register_feedback(feedback: schemas.FeedbackCreate, current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    # Create feedback interaction
    db.add(models.Interaction(
        customer_id=current_user.id,
        property_id=feedback.property_id,
        interaction_type="click",
        details=f"Feedback Rating: {feedback.rating}/5. Comment: {feedback.comment or 'None'}"
    ))
    db.commit()
    
    # Re-run agent loops
    agents.run_agent_loop_for_customer(current_user.id, db)
    return {"status": "Feedback recorded successfully"}

@app.get("/analytics")
def get_dashboard_analytics(db: Session = Depends(get_db)):
    """Admin dashboard stats."""
    return analytics.get_admin_analytics(db)

@app.get("/agent/logs", response_model=List[schemas.AgentLogResponse])
def get_agent_logs(current_user: models.Customer = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    """Retrieve autonomous agent activity logs for the current user."""
    return db.query(models.AgentLog).filter(
        models.AgentLog.customer_id == current_user.id
    ).order_by(models.AgentLog.timestamp.desc()).all()

@app.get("/admin/customers")
def get_admin_customers(db: Session = Depends(get_db)):
    """Retrieve full customer list and their current segments for the admin board."""
    customers = db.query(models.Customer).all()
    if not customers:
        return []
        
    segments = ml_engine.segment_customers(customers)
    
    res = []
    for c in customers:
        seg_name = next((s["cluster_name"] for s in segments if s["customer_id"] == c.id), "Unassigned")
        
        # Get behavior predictions
        c_interactions = db.query(models.Interaction).filter(models.Interaction.customer_id == c.id).all()
        behavior = dl_engine.predict_customer_behavior(c_interactions, c.budget or 5000000.0)
        
        # Get latest agent action log
        latest_action = db.query(models.AgentLog).filter(
            models.AgentLog.customer_id == c.id
        ).order_by(models.AgentLog.timestamp.desc()).first()
        
        res.append({
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "budget": c.budget,
            "segment": seg_name,
            "purchase_intent": behavior["purchase_intent"],
            "churn_probability": behavior["churn_probability"],
            "next_property_category": behavior["next_property_category"],
            "latest_agent_action": latest_action.action_taken if latest_action else "None",
            "latest_agent_details": latest_action.log_details if latest_action else "None"
        })
    return res

@app.post("/admin/customers/{customer_id}/simulate")
def simulate_customer(customer_id: int, db: Session = Depends(get_db)):
    """Admin triggers a simulation cycle of synthetic customer interactions and logs."""
    customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    # Inject synthetic interactions
    journey = gen_ai.simulate_synthetic_customer_journey(customer_id)
    for step in journey:
        db.add(models.Interaction(
            customer_id=step["customer_id"],
            interaction_type=step["interaction_type"],
            details=step["details"],
            timestamp=step["timestamp"]
        ))
    db.commit()
    
    # Run Agent Loop
    agents.run_agent_loop_for_customer(customer_id, db)
    return {"message": "Customer activity simulation completed successfully."}
