from sqlalchemy import Column, Integer, String, Float, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    created_at = Column(JSON) # Simple timestamp or datetime
    is_onboarded = Column(Boolean, default=False)
    total_savings = Column(Float, default=0.0, nullable=False)

    profile = relationship("FinancialProfile", back_populates="user", uselist=False)

class FinancialProfile(Base):
    __tablename__ = "financial_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    
    # Financial Inputs
    age = Column(Integer)
    income = Column(Float)
    expenses = Column(Float)
    savings = Column(Float)
    debt = Column(Float, default=0.0)
    currency = Column(String, default="USD")
    
    # AI Results (Stored as JSON for flexibility)
    analysis_data = Column(JSON) # health_score, fire_status, etc.
    recommendations = Column(JSON) # investment_recommendation
    impact_data = Column(JSON) # annual_savings_improvement, etc.

    user = relationship("User", back_populates="profile")
