import torch
import torch.nn as nn
import torch.optim as optim
import numpy as np
from typing import List, Dict, Any, Tuple
from datetime import datetime
from . import models

# Define the PyTorch LSTM network
class BehaviorLSTM(nn.Module):
    def __init__(self, input_dim: int = 4, hidden_dim: int = 16, num_categories: int = 3):
        super(BehaviorLSTM, self).__init__()
        self.hidden_dim = hidden_dim
        self.lstm = nn.LSTM(input_dim, hidden_dim, batch_first=True)
        # Output layers
        self.fc_intent = nn.Linear(hidden_dim, 1)  # Purchase intent (0 to 1)
        self.fc_churn = nn.Linear(hidden_dim, 1)   # Churn probability (0 to 1)
        self.fc_category = nn.Linear(hidden_dim, num_categories) # Category probabilities
        
    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        # x shape: [batch, seq_len, input_dim]
        lstm_out, (hn, cn) = self.lstm(x)
        # Take the output of the last sequence step: [batch, hidden_dim]
        last_out = lstm_out[:, -1, :]
        
        intent = torch.sigmoid(self.fc_intent(last_out))
        churn = torch.sigmoid(self.fc_churn(last_out))
        category_logits = self.fc_category(last_out)
        
        return intent, churn, category_logits

# Global model cache
dl_model = None

def get_or_train_dl_model() -> BehaviorLSTM:
    global dl_model
    if dl_model is not None:
        return dl_model

    # Initialize model
    model = BehaviorLSTM(input_dim=4, hidden_dim=16, num_categories=3)
    
    # Train the model with lightweight synthetic interaction sequences
    # Feature inputs: [interaction_type_id, time_difference_days, budget_match, interaction_intensity]
    np.random.seed(42)
    torch.manual_seed(42)
    
    # Create synthetic sequence dataset: 200 samples of sequence length 5
    batch_size = 200
    seq_len = 5
    input_dim = 4
    
    X_train_raw = np.random.uniform(0.0, 1.0, (batch_size, seq_len, input_dim))
    # Map types (0=view, 1=save, 2=chat, 3=revisit)
    X_train_raw[:, :, 0] = np.random.choice([0, 1, 2, 3], (batch_size, seq_len))
    
    X_train = torch.tensor(X_train_raw, dtype=torch.float32)
    
    # Generate labels based on interaction patterns
    # Higher savings/revisits = higher purchase intent, lower churn
    intent_labels = []
    churn_labels = []
    category_labels = []
    
    for seq in X_train_raw:
        saves = np.sum(seq[:, 0] == 1)
        revisits = np.sum(seq[:, 0] == 3)
        views = np.sum(seq[:, 0] == 0)
        chats = np.sum(seq[:, 0] == 2)
        
        # Calculate intent: savings and revisits increase intent
        intent = 0.2 + 0.15 * saves + 0.12 * revisits + 0.05 * chats
        intent = min(0.95, max(0.05, intent))
        intent_labels.append([intent])
        
        # Calculate churn: long time differences and low chats increase churn
        time_elapsed = np.sum(seq[:, 1]) # Cumulative days between clicks
        churn = 0.1 + 0.15 * time_elapsed - 0.1 * saves - 0.08 * chats
        churn = min(0.95, max(0.05, churn))
        churn_labels.append([churn])
        
        # Determine next likely property type based on preference biases
        category = np.argmax([views + saves, chats + revisits, saves + revisits])
        category_labels.append(category)
        
    y_intent = torch.tensor(intent_labels, dtype=torch.float32)
    y_churn = torch.tensor(churn_labels, dtype=torch.float32)
    y_cat = torch.tensor(category_labels, dtype=torch.long)
    
    # Training Loop
    optimizer = optim.Adam(model.parameters(), lr=0.01)
    criterion_mse = nn.MSELoss()
    criterion_ce = nn.CrossEntropyLoss()
    
    model.train()
    for epoch in range(15):  # Quick 15 epochs to stabilize weights
        optimizer.zero_grad()
        p_intent, p_churn, p_cat_logits = model(X_train)
        
        loss = (
            criterion_mse(p_intent, y_intent) + 
            criterion_mse(p_churn, y_churn) + 
            criterion_ce(p_cat_logits, y_cat)
        )
        loss.backward()
        optimizer.step()
        
    model.eval()
    dl_model = model
    return dl_model

def predict_customer_behavior(interactions: List[models.Interaction], customer_budget: float) -> Dict[str, Any]:
    """
    Compile customer interactions into a tensor sequence and query the LSTM model for:
    - Purchase Intent (0 - 100%)
    - Churn Probability (0 - 100%)
    - Next Likely Property Category (Apartment, Villa, Plot)
    """
    model = get_or_train_dl_model()
    
    # Standard fallback if no interactions exist
    if not interactions:
        return {
            "purchase_intent": 20.0,
            "churn_probability": 35.0,
            "next_property_category": "Apartment"
        }
    
    # Sort interactions by timestamp
    sorted_interactions = sorted(interactions, key=lambda x: x.timestamp)
    
    # Construct sequence of length 5 (pad with zeros if fewer than 5)
    seq_len = 5
    features = []
    
    # Types dictionary
    type_map = {"view": 0.0, "save": 1.0, "chat": 2.0, "revisit": 3.0}
    
    for i in range(seq_len):
        if i < len(sorted_interactions):
            idx = len(sorted_interactions) - seq_len + i
            if idx < 0:
                # Padding step
                features.append([0.0, 0.0, 0.0, 0.0])
                continue
                
            item = sorted_interactions[idx]
            
            # Feature 1: Interaction Type
            type_id = type_map.get(item.interaction_type, 0.0)
            
            # Feature 2: Time elapsed since prior interaction (normalized, max 10 days)
            if idx > 0:
                time_diff = (item.timestamp - sorted_interactions[idx-1].timestamp).total_seconds() / 86400.0
            else:
                time_diff = 0.0
            time_diff_norm = min(1.0, time_diff / 10.0)
            
            # Feature 3: Price relative match (budget deviation ratio)
            budget_diff_norm = 0.5
            if item.property and customer_budget:
                price_diff = abs(item.property.price - customer_budget)
                budget_diff_norm = min(1.0, price_diff / customer_budget)
                
            # Feature 4: Interaction intensity (length of logs or duration representation)
            intensity = 0.5
            if item.interaction_type == "chat" and item.details:
                intensity = min(1.0, len(item.details) / 100.0)
                
            features.append([type_id, time_diff_norm, budget_diff_norm, intensity])
        else:
            # Padding step
            features.append([0.0, 0.0, 0.0, 0.0])
            
    # Reshape sequence: [1, seq_len, input_dim]
    input_tensor = torch.tensor([features], dtype=torch.float32)
    
    with torch.no_grad():
        intent, churn, cat_logits = model(input_tensor)
        
    intent_val = round(float(intent[0, 0]) * 100, 1)
    churn_val = round(float(churn[0, 0]) * 100, 1)
    
    categories = ["Apartment", "Villa", "Plot"]
    cat_idx = int(torch.argmax(cat_logits[0]))
    next_cat = categories[cat_idx]
    
    return {
        "purchase_intent": intent_val,
        "churn_probability": churn_val,
        "next_property_category": next_cat
    }
