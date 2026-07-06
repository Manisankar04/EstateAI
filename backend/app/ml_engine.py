import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestRegressor
from typing import List, Dict, Any, Tuple
from . import models

# Globally cached Random Forest model
rf_model = None
rf_feature_names = ["budget_match", "city_match", "type_match", "bedroom_match"]

def segment_customers(customers: List[models.Customer]) -> List[Dict[str, Any]]:
    """
    Segment customers into clusters using K-Means based on Age, Income, and Budget.
    """
    if len(customers) < 3:
        # Fallback segmentation for very few users
        segmented = []
        for i, c in enumerate(customers):
            cluster_id = i % 3
            cluster_name = ["Budget-Conscious Buyers", "Mid-Range Seekers", "Luxury Investors"][cluster_id]
            segmented.append({
                "customer_id": c.id,
                "cluster_id": cluster_id,
                "cluster_name": cluster_name
            })
        return segmented

    data = []
    for c in customers:
        data.append([
            c.age or 35,
            c.income or 50000,
            c.budget or 200000
        ])
    
    df = pd.DataFrame(data, columns=["age", "income", "budget"])
    
    # Normalize features for K-Means
    df_norm = (df - df.mean()) / (df.std() + 1e-8)
    
    kmeans = KMeans(n_clusters=min(3, len(customers)), random_state=42, n_init=10)
    kmeans.fit(df_norm)
    
    cluster_names = {
        0: "Budget-Conscious Starters",
        1: "Affluent Home-Seekers",
        2: "Ultra-High-Net-Worth Investors"
    }
    
    segmented = []
    for idx, c in enumerate(customers):
        cid = int(kmeans.labels_[idx])
        segmented.append({
            "customer_id": c.id,
            "cluster_id": cid,
            "cluster_name": cluster_names.get(cid, f"Segment {cid}")
        })
    return segmented

def compute_similarity_features(customer: models.Customer, property: models.Property) -> np.ndarray:
    """
    Compute similarity features between a customer profile and a property listing.
    """
    # 1. Budget Match (exact/under budget = 0.5 to 1.0, fallback within +15% = 0.0 to 0.5, outside = 0.0)
    # If the purpose is RENT, budget represents monthly rent.
    is_rent = (customer.purpose or "").lower() == "rent"
    budget = customer.budget or (30000.0 if is_rent else 5000000.0)
    if budget <= 0.0:
        budget = 30000.0 if is_rent else 5000000.0
    
    price = property.monthly_rent if is_rent else property.price
    if price is None:
        price = 0.0
        
    if price <= budget:
        budget_match = 1.0 - 0.5 * ((budget - price) / budget)
    else:
        diff_pct = (price - budget) / budget
        if diff_pct <= 0.15:
            budget_match = 0.5 * (1.0 - (diff_pct / 0.15))
        else:
            budget_match = 0.0
        
    # 2. City Match
    city_match = 1.0 if (customer.preferred_city and customer.preferred_city.lower().strip() == property.city.lower().strip()) else 0.0
    
    # 3. Property Type Match
    type_match = 1.0 if (customer.property_type and customer.property_type.lower().strip() == property.property_type.lower().strip()) else 0.0
    
    # 4. Bedroom Match (min bedrooms requirement)
    req_beds = customer.bedrooms or 2
    bedroom_match = 1.0 if property.bedrooms >= req_beds else 0.0
        
    return np.array([budget_match, city_match, type_match, bedroom_match])

def train_rf_recommender():
    """
    Train a Random Forest Regressor on synthetic match profiles to establish recommendation capability.
    """
    global rf_model
    np.random.seed(42)
    
    # Generate synthetic training sets representing customer-property pairings
    # Feature order: budget_match, city_match, type_match, bedroom_match
    X_train = np.random.uniform(0.0, 1.0, (1000, 4))
    
    # Compute ground truth compatibility scores (linear + interaction terms + noise)
    y_train = (
        0.40 * X_train[:, 0] +  # Budget weight
        0.25 * X_train[:, 1] +  # City weight
        0.20 * X_train[:, 2] +  # Type weight
        0.15 * X_train[:, 3]    # Bedroom weight
    )
    # Add minor noise
    y_train += np.random.normal(0, 0.02, 1000)
    y_train = np.clip(y_train, 0.0, 1.0)
    
    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X_train, y_train)
    rf_model = model

def predict_match_score(customer: models.Customer, property: models.Property) -> Tuple[float, Dict[str, float]]:
    """
    Predict a compatibility match percentage (0-100%) and explain features using Random Forest importance.
    """
    global rf_model
    if rf_model is None:
        train_rf_recommender()
        
    features = compute_similarity_features(customer, property)
    features_reshaped = features.reshape(1, -1)
    
    predicted_raw = rf_model.predict(features_reshaped)[0]
    match_percentage = round(predicted_raw * 100, 2)
    
    # If customer is looking for Investment, boost the score based on expected ROI
    if (customer.purpose or "").lower() == "investment" and property.roi_percentage:
        boost = min(15.0, float(property.roi_percentage))
        match_percentage = min(100.0, match_percentage + boost)
    
    # Calculate feature importances based on RF importances modulated by actual feature values
    importances = rf_model.feature_importances_
    explanation = {}
    total_impact = 0.0
    
    for name, value, imp in zip(rf_feature_names, features, importances):
        impact = value * imp
        explanation[name] = impact
        total_impact += impact
        
    # Normalize explanation ratios
    if total_impact > 0:
        explanation = {k: round((v / total_impact) * 100, 1) for k, v in explanation.items()}
    else:
        explanation = {name: round(imp * 100, 1) for name, imp in zip(rf_feature_names, importances)}
        
    return match_percentage, explanation
