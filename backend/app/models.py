from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=False)
    age = Column(Integer, nullable=True)
    income = Column(Float, nullable=True)
    budget = Column(Float, nullable=True)
    preferred_city = Column(String, nullable=True)
    preferred_area = Column(String, nullable=True)
    property_type = Column(String, nullable=True)  # Apartment, Villa, Plot
    bedrooms = Column(Integer, nullable=True)
    amenities_required = Column(String, nullable=True)  # Comma-separated list
    purpose = Column(String, nullable=True)  # Buy, Rent, Investment
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    interactions = relationship("Interaction", back_populates="customer", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="customer", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="customer", cascade="all, delete-orphan")
    agent_logs = relationship("AgentLog", back_populates="customer", cascade="all, delete-orphan")

class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=False)
    location = Column(String, nullable=False)
    city = Column(String, index=True, nullable=False)
    price = Column(Float, nullable=False)
    area_sqft = Column(Float, nullable=False)
    bedrooms = Column(Integer, nullable=False)
    bathrooms = Column(Integer, nullable=False)
    property_type = Column(String, nullable=False, default="Apartment")
    amenities = Column(String, nullable=True)  # Comma-separated list
    image_url = Column(String, nullable=True)
    nearby_schools = Column(String, nullable=True)  # Comma-separated list
    nearby_hospitals = Column(String, nullable=True)  # Comma-separated list
    agent_name = Column(String, nullable=True)
    agent_contact = Column(String, nullable=True)
    status = Column(String, nullable=False, default="AVAILABLE")  # AVAILABLE, BOOKED, RENTED
    booked_by_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    booked_at = Column(DateTime, nullable=True)
    purpose = Column(String, nullable=False, default="Buy")  # Buy, Rent, Investment
    monthly_rent = Column(Float, nullable=True)
    advance_deposit = Column(Float, nullable=True)
    lease_duration = Column(Integer, nullable=True)
    expected_appreciation = Column(Float, nullable=True)
    rental_yield = Column(Float, nullable=True)
    roi_percentage = Column(Float, nullable=True)
    investment_score = Column(Float, nullable=True)

    # Relationships
    interactions = relationship("Interaction", back_populates="property")
    recommendations = relationship("Recommendation", back_populates="property")

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    interaction_type = Column(String, nullable=False)  # view, save, click, search, revisit
    details = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="interactions")
    property = relationship("Property", back_populates="interactions")

class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    match_score = Column(Float, nullable=False)  # Percentage score e.g., 85.5
    recommendation_type = Column(String, nullable=False)  # ML, DL, Agent
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="recommendations")
    property = relationship("Property", back_populates="recommendations")

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    sender = Column(String, nullable=False)  # user, bot
    message = Column(Text, nullable=False)
    intent = Column(String, nullable=True)
    sentiment = Column(String, nullable=True)
    entities = Column(Text, nullable=True)  # JSON-string of extracted entities
    timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="conversations")

class AgentLog(Base):
    __tablename__ = "agent_logs"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    agent_name = Column(String, nullable=False)  # Perception, Memory, Reasoning, Planner, Action
    action_taken = Column(String, nullable=False)
    log_details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="agent_logs")
