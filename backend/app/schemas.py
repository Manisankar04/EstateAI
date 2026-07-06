from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# Customer Onboarding & Auth Schemas
class CustomerSignup(BaseModel):
    username: str
    email: EmailStr
    password: str
    name: str
    age: Optional[int] = None
    income: Optional[float] = None
    budget: Optional[float] = None
    preferred_city: Optional[str] = None
    preferred_area: Optional[str] = None
    property_type: Optional[str] = "Apartment"  # Apartment, Villa, Plot
    bedrooms: Optional[int] = 2
    amenities_required: Optional[str] = ""  # Comma-separated
    purpose: Optional[str] = "Buy"  # Buy, Rent, Investment

class CustomerLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class CustomerPreferencesUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    income: Optional[float] = None
    budget: Optional[float] = None
    preferred_city: Optional[str] = None
    preferred_area: Optional[str] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    amenities_required: Optional[str] = None
    purpose: Optional[str] = None

class CustomerResponse(BaseModel):
    id: int
    username: str
    email: str
    name: str
    age: Optional[int]
    income: Optional[float]
    budget: Optional[float]
    preferred_city: Optional[str]
    preferred_area: Optional[str]
    property_type: Optional[str]
    bedrooms: Optional[int]
    amenities_required: Optional[str]
    purpose: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

# Property Schemas
class PropertyResponse(BaseModel):
    id: int
    title: str
    description: str
    location: str
    city: str
    price: float
    area_sqft: float
    bedrooms: int
    bathrooms: int
    property_type: str
    amenities: Optional[str]
    image_url: Optional[str]
    nearby_schools: Optional[str]
    nearby_hospitals: Optional[str]
    agent_name: Optional[str]
    agent_contact: Optional[str]
    status: str
    booked_by_id: Optional[int] = None
    booked_at: Optional[datetime] = None
    purpose: str
    monthly_rent: Optional[float] = None
    advance_deposit: Optional[float] = None
    lease_duration: Optional[int] = None
    expected_appreciation: Optional[float] = None
    rental_yield: Optional[float] = None
    roi_percentage: Optional[float] = None
    investment_score: Optional[float] = None

    class Config:
        from_attributes = True

# Recommendation Schemas
class RecommendationResponse(BaseModel):
    id: int
    customer_id: int
    property: PropertyResponse
    match_score: float
    recommendation_type: str
    created_at: datetime

    class Config:
        from_attributes = True

# Chat Schemas
class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    customer_id: int
    sender: str
    message: str
    intent: Optional[str]
    sentiment: Optional[str]
    entities: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

# Agent Log Schemas
class AgentLogResponse(BaseModel):
    id: int
    customer_id: int
    agent_name: str
    action_taken: str
    log_details: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

# Feedback Schema
class FeedbackCreate(BaseModel):
    property_id: int
    rating: int  # 1 to 5
    comment: Optional[str] = None
