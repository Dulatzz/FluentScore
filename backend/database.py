from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text, Boolean, DECIMAL, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from sqlalchemy.sql import func
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres@localhost:5432/fluentscore")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    user_id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255))
    date_joined = Column(DateTime, default=func.now())
    subscription_status = Column(String(50), default='free')
    subscription_start = Column(DateTime)
    subscription_end = Column(DateTime)
    role = Column(String(50), default='user')
    
    # Relationships
    messages_sent = relationship("Message", foreign_keys="Message.sender_id", back_populates="sender")
    messages_received = relationship("Message", foreign_keys="Message.receiver_id", back_populates="receiver")
    notifications = relationship("Notification", back_populates="user")
    progress_records = relationship("ProgressTracking", back_populates="user")
    payments = relationship("Payment", back_populates="user")
    attempts = relationship("UserAttempt", back_populates="user")

class Message(Base):
    __tablename__ = "messages"
    message_id = Column(Integer, primary_key=True)
    sender_id = Column(Integer, ForeignKey('users.user_id'))
    receiver_id = Column(Integer, ForeignKey('users.user_id'))
    content = Column(Text)
    created_at = Column(DateTime, default=func.now())
    is_read = Column(Boolean, default=False)
    
    sender = relationship("User", foreign_keys=[sender_id], back_populates="messages_sent")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="messages_received")

class Notification(Base):
    __tablename__ = "notifications"
    notification_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.user_id'))
    type = Column(String(50))
    title = Column(String(255))
    content = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=func.now())
    
    user = relationship("User", back_populates="notifications")

class ProgressTracking(Base):
    __tablename__ = "progress_tracking"
    progress_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.user_id'))
    exercise_type = Column(String(100))
    score = Column(DECIMAL(5,2))
    duration_minutes = Column(Integer)
    date_completed = Column(DateTime, default=func.now())
    feedback = Column(Text)
    
    user = relationship("User", back_populates="progress_records")

class Payment(Base):
    __tablename__ = "payments"
    payment_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.user_id'))
    amount = Column(DECIMAL(10,2))
    currency = Column(String(10), default='USD')
    status = Column(String(50))
    subscription_type = Column(String(100))
    payment_date = Column(DateTime, default=func.now())
    
    user = relationship("User", back_populates="payments")

class Translation(Base):
    __tablename__ = "translations"
    translation_id = Column(Integer, primary_key=True)
    key = Column(String(255))
    en = Column(Text)
    ru = Column(Text)
    kk = Column(Text)


class IELTS_Task(Base):
    __tablename__ = "ielts_tasks"
    id = Column(Integer, primary_key=True)
    type = Column(String(20), nullable=False)  # READING, LISTENING, WRITING
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    audio_url = Column(String(500))
    metadata_json = Column(Text)
    created_at = Column(DateTime, default=func.now())

    questions = relationship("TaskQuestion", back_populates="task", cascade="all, delete-orphan")
    attempts = relationship("UserAttempt", back_populates="task")


class TaskQuestion(Base):
    __tablename__ = "task_questions"
    id = Column(Integer, primary_key=True)
    task_id = Column(Integer, ForeignKey("ielts_tasks.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(50), nullable=False)
    correct_answer = Column(Text, nullable=False)
    question_order = Column(Integer, default=1)

    task = relationship("IELTS_Task", back_populates="questions")


class UserAttempt(Base):
    __tablename__ = "user_attempts"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    task_id = Column(Integer, ForeignKey("ielts_tasks.id"), nullable=False)
    score = Column(DECIMAL(4, 1))
    feedback = Column(Text)
    response_text = Column(Text)
    answers_json = Column(Text)
    completion_date = Column(DateTime, default=func.now())

    user = relationship("User", back_populates="attempts")
    task = relationship("IELTS_Task", back_populates="attempts")

class UserSettings(Base):
    """Choices the user made: consent to AI assessment, accepted terms, finished introduction."""
    __tablename__ = "user_settings"
    user_id = Column(Integer, ForeignKey("users.user_id"), primary_key=True)
    ai_consent = Column(Boolean, default=False, nullable=False)
    ai_consent_at = Column(DateTime)
    terms_version = Column(String(20))
    terms_accepted_at = Column(DateTime)
    onboarded_at = Column(DateTime)


class AiFeedback(Base):
    """A user's report that an automatic assessment looks wrong; reviewed by a person."""
    __tablename__ = "ai_feedback"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    progress_id = Column(Integer)
    reason = Column(Text)
    status = Column(String(20), default="new")
    created_at = Column(DateTime, default=func.now())


def init_db():
    Base.metadata.create_all(bind=engine)