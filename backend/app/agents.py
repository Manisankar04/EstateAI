from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import json
from . import models, ml_engine, gen_ai

def run_agent_loop_for_customer(customer_id: int, db: Session) -> dict:
    """
    Run an end-to-end Agentic AI loop for a specific customer.
    Runs 5 specialized agents and commits logs of their findings and actions.
    """
    customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not customer:
        return {"error": "Customer not found"}

    agent_actions_summary = {}

    # -------------------------------------------------------------
    # 1. Perception Agent: Scans recent customer interactions
    # -------------------------------------------------------------
    recent_interactions = db.query(models.Interaction)\
        .filter(models.Interaction.customer_id == customer_id)\
        .order_by(models.Interaction.timestamp.desc())\
        .limit(10).all()
        
    views_count = sum(1 for x in recent_interactions if x.interaction_type == "view")
    saves_count = sum(1 for x in recent_interactions if x.interaction_type == "save")
    chats_count = sum(1 for x in recent_interactions if x.interaction_type == "chat")
    
    perception_msg = (
        f"Detected {len(recent_interactions)} interactions recently. "
        f"Breakdown: {views_count} views, {saves_count} saves, {chats_count} chats."
    )
    
    db.add(models.AgentLog(
        customer_id=customer_id,
        agent_name="Perception Agent",
        action_taken="Scan Clickstream Logs",
        log_details=perception_msg
    ))
    agent_actions_summary["Perception"] = perception_msg

    # -------------------------------------------------------------
    # 2. Memory Agent: Recalls historical search parameters and context
    # -------------------------------------------------------------
    memory_msg = (
        f"Recalled customer profile: budget of ₹{customer.budget/100000:.1f} Lakhs, "
        f"preferred location '{customer.preferred_area}, {customer.preferred_city}', "
        f"looking for {customer.bedrooms} BHK {customer.property_type}s for {customer.purpose}."
    )
    
    db.add(models.AgentLog(
        customer_id=customer_id,
        agent_name="Memory Agent",
        action_taken="Load Preference Memory",
        log_details=memory_msg
    ))
    agent_actions_summary["Memory"] = memory_msg

    # -------------------------------------------------------------
    # 3. Reasoning Agent: Evaluates activity triggers or bottlenecks
    # -------------------------------------------------------------
    # Check if user has saved listings
    saved_properties = db.query(models.Property)\
        .join(models.Interaction)\
        .filter(
            models.Interaction.customer_id == customer_id,
            models.Interaction.interaction_type == "save"
        ).all()
        
    reasoning_actions = []
    has_friction = False
    
    if saves_count == 0 and views_count > 3:
        reasoning_actions.append("User is viewing multiple properties but not saving any. Possibility of price-budget friction or location misalignment.")
        has_friction = True
    elif len(recent_interactions) == 0:
        reasoning_actions.append("User is currently inactive. System warning: Churn Risk high.")
    else:
        reasoning_actions.append("User is actively browsing. Focus is on property exploration.")
        
    # Check budget match against what they viewed
    viewed_properties = db.query(models.Property)\
        .join(models.Interaction)\
        .filter(
            models.Interaction.customer_id == customer_id,
            models.Interaction.interaction_type == "view"
        ).all()
        
    for p in viewed_properties[:3]:
        if customer.budget and p.price > customer.budget * 1.2:
            reasoning_actions.append(f"Reasoning Alert: Viewed property '{p.title}' (₹{p.price/100000:.1f} Lakhs) exceeds budget ceiling.")
            has_friction = True
            
    reason_msg = " | ".join(reasoning_actions)
    db.add(models.AgentLog(
        customer_id=customer_id,
        agent_name="Reasoning Agent",
        action_taken="Evaluate Friction & Churn Indicators",
        log_details=reason_msg
    ))
    agent_actions_summary["Reasoning"] = reason_msg

    # -------------------------------------------------------------
    # 4. Planner Agent: Formulates next engagement steps
    # -------------------------------------------------------------
    # Find matching properties in database for planner
    db_properties = db.query(models.Property).all()
    best_prop = None
    best_score = 0.0
    
    for p in db_properties:
        score, _ = ml_engine.predict_match_score(customer, p)
        if score > best_score:
            best_score = score
            best_prop = p
            
    plan_steps = []
    if best_prop:
        plan_steps.append(f"Generate personalized copy for Property '{best_prop.title}' (Match Score: {best_score}%).")
        if has_friction or len(recent_interactions) <= 2:
            plan_steps.append("Schedule a follow-up promotional notification to re-engage client.")
        plan_steps.append("Schedule a tentative physical property showing.")
    else:
        plan_steps.append("No active listings found in database. Search for synthetic properties.")
        
    plan_msg = " -> ".join(plan_steps)
    db.add(models.AgentLog(
        customer_id=customer_id,
        agent_name="Planner Agent",
        action_taken="Generate Customer Engagement Plan",
        log_details=plan_msg
    ))
    agent_actions_summary["Planner"] = plan_msg

    # -------------------------------------------------------------
    # 5. Action Agent: Executes the engagement plan
    # -------------------------------------------------------------
    action_logs = []
    if best_prop:
        # Generates personalized copywriting
        c_dict = {
            "name": customer.name,
            "budget": customer.budget,
            "purpose": customer.purpose,
            "preferred_city": customer.preferred_city,
            "preferred_area": customer.preferred_area,
            "bedrooms": customer.bedrooms,
            "property_type": customer.property_type
        }
        personalized_description = gen_ai.generate_personalized_desc(
            best_prop.title, best_prop.description, best_prop.price, c_dict
        )
        action_logs.append(f"Personalized Copy Generated: '{personalized_description[:100]}...'")
        
        # Generates Promotional copy
        promo_text = gen_ai.generate_promotional_message(best_prop.title, best_prop.price, c_dict)
        action_logs.append(f"Drafted Promotional SMS/Email: '{promo_text}'")
        
        # Schedule physical tour automatically (simulated)
        visit_date = (datetime.utcnow() + timedelta(days=2)).strftime("%A at %I:%M %p")
        action_logs.append(f"Tentative physical tour auto-scheduled for {visit_date} for property '{best_prop.title}' (Agent: {best_prop.agent_name}).")
        
        # Add a recommendation record to recommendation database cache
        rec = models.Recommendation(
            customer_id=customer_id,
            property_id=best_prop.id,
            match_score=best_score,
            recommendation_type="Agent"
        )
        db.add(rec)
    else:
        action_logs.append("No actions performed. Waiting for property list updates.")
        
    action_msg = " | ".join(action_logs)
    db.add(models.AgentLog(
        customer_id=customer_id,
        agent_name="Action Agent",
        action_taken="Execute Promotions & Auto-Schedule Visits",
        log_details=action_msg
    ))
    agent_actions_summary["Action"] = action_msg

    db.commit()
    return agent_actions_summary
