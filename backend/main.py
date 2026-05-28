import json
import re
from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Form, Query
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, List, Optional
from google.cloud import speech
from sqlalchemy.orm import Session
from sqlalchemy import or_
import requests
from datetime import datetime, timedelta
from pydantic import BaseModel

from dotenv import load_dotenv
import os

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

from .database import (
    SessionLocal,
    User,
    Message,
    Notification,
    ProgressTracking,
    Payment,
    Translation,
    IELTS_Task,
    TaskQuestion,
    UserAttempt,
    init_db,
)

app = FastAPI()

@app.on_event("startup")
def on_startup():
    init_db()
    db = SessionLocal()
    try:
        seed_ielts_data(db)
    finally:
        db.close()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
security = HTTPBasic()


class TaskQuestionAnswerDTO(BaseModel):
    question_id: int
    answer: str


class ObjectiveSubmitDTO(BaseModel):
    answers: List[TaskQuestionAnswerDTO]


class WritingSubmitDTO(BaseModel):
    """Submit preset task via task_id, or your own prompt via custom_question (task_id optional then)."""
    task_id: Optional[int] = None
    essay_text: str
    duration_minutes: int = 40
    custom_question: Optional[str] = None


class TaskSelectionDTO(BaseModel):
    task_id: int

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(
    credentials: HTTPBasicCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == credentials.username).first()
    if not user or user.password_hash != credentials.password:
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Basic"},
        )
    return user


def normalize_answer(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip().lower())


def ielts_band_from_correct(correct_answers: int) -> float:
    score_map = {
        39: 9.0, 38: 8.5, 37: 8.5, 36: 8.0, 35: 8.0, 34: 7.5, 33: 7.5,
        32: 7.5, 31: 7.0, 30: 7.0, 29: 6.5, 28: 6.5, 27: 6.5, 26: 6.0,
        25: 6.0, 24: 6.0, 23: 6.0, 22: 5.5, 21: 5.5, 20: 5.5, 19: 5.0,
        18: 5.0, 17: 5.0, 16: 5.0, 15: 4.5, 14: 4.5, 13: 4.5, 12: 4.0,
        11: 4.0, 10: 4.0, 9: 3.5, 8: 3.5, 7: 3.0, 6: 3.0, 5: 2.5, 4: 2.5,
        3: 2.0, 2: 1.5, 1: 1.0, 0: 0.0
    }
    return score_map.get(correct_answers, 0.0)


def grade_writing_with_gemini(essay_text: str, task_prompt: Optional[str] = None):
    if not GEMINI_API_KEY:
        return {"error": "API key is missing"}

    task_block = ""
    if task_prompt and task_prompt.strip():
        task_block = (
            "The candidate was asked to write about the following (use this for Task Achievement):\n"
            f"{task_prompt.strip()}\n\n"
        )

    prompt = (
        "Grade this IELTS essay based on: Task Achievement, Coherence and Cohesion, "
        "Lexical Resource, Grammatical Range and Accuracy. "
        "Return a band score from 0 to 9, detailed feedback for each criterion, "
        "and a high-band sample answer. "
        "If possible return JSON in this shape: "
        "{\"band_score\":7.0,\"detailed_feedback\":{\"task_achievement\":\"...\","
        "\"coherence\":\"...\",\"lexical_resource\":\"...\",\"grammatical_range\":\"...\"},"
        "\"sample_answer\":\"...\"}. "
        "If you cannot return JSON, return readable sections with headings. \n\n"
        f"{task_block}"
        f"Essay:\n{essay_text}"
    )

    response = requests.post(
        f"{GEMINI_API_URL}?key={GEMINI_API_KEY}",
        headers={"Content-Type": "application/json"},
        json={"contents": [{"role": "user", "parts": [{"text": prompt}]}]},
        timeout=30,
    )
    response.raise_for_status()
    result = response.json()

    if "candidates" not in result or not result["candidates"]:
        return {"error": "Empty Gemini response"}

    raw_text = result["candidates"][0]["content"]["parts"][0]["text"]
    cleaned = re.sub(r"```json\n|\n```", "", raw_text.strip())
    return parse_writing_gemini_response(cleaned)


def parse_writing_gemini_response(raw_text: str) -> Dict:
    fallback = {
        "band_score": 0.0,
        "detailed_feedback": {
            "task_achievement": "",
            "coherence": "",
            "lexical_resource": "",
            "grammatical_range": "",
        },
        "sample_answer": "",
        "formatted_feedback": raw_text.strip(),
    }

    try:
        parsed = json.loads(raw_text)
        band = (
            parsed.get("band_score")
            or parsed.get("overall")
            or 0
        )
        feedback = parsed.get("detailed_feedback")
        if not isinstance(feedback, dict):
            feedback = {
                "task_achievement": parsed.get("task_achievement", ""),
                "coherence": parsed.get("coherence", ""),
                "lexical_resource": parsed.get("lexical_resource", ""),
                "grammatical_range": parsed.get("grammatical_range", ""),
            }
        sample_answer = parsed.get("sample_answer", "")
        formatted_feedback = (
            f"Band Score: {band}\n"
            f"Task Achievement: {feedback.get('task_achievement', '')}\n"
            f"Coherence and Cohesion: {feedback.get('coherence', '')}\n"
            f"Lexical Resource: {feedback.get('lexical_resource', '')}\n"
            f"Grammatical Range and Accuracy: {feedback.get('grammatical_range', '')}\n"
        )
        return {
            "band_score": float(band),
            "detailed_feedback": feedback,
            "sample_answer": sample_answer,
            "formatted_feedback": formatted_feedback.strip(),
        }
    except json.JSONDecodeError:
        band_match = re.search(r"(band score|overall)[^\d]*(\d(?:\.\d)?)", raw_text, flags=re.IGNORECASE)
        band_score = float(band_match.group(2)) if band_match else 0.0
        sample_match = re.search(r"sample answer[:\s]*(.*)", raw_text, flags=re.IGNORECASE | re.DOTALL)
        sample_answer = sample_match.group(1).strip() if sample_match else ""
        return {
            **fallback,
            "band_score": band_score,
            "sample_answer": sample_answer,
        }


def serialize_task(task: IELTS_Task) -> Dict:
    metadata = {}
    if task.metadata_json:
        try:
            metadata = json.loads(task.metadata_json)
        except json.JSONDecodeError:
            metadata = {}

    return {
        "id": task.id,
        "type": task.type,
        "title": task.title,
        "content": task.content,
        "audio_url": task.audio_url,
        "metadata": metadata,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "question_order": q.question_order,
            }
            for q in sorted(task.questions, key=lambda x: x.question_order)
        ],
    }


def build_objective_questions(topic: str, context_hint: str) -> List[Dict]:
    return [
        {
            "question_text": f"[MCQ] What is the main focus of the text/audio about {topic}? A) Budget cuts B) {context_hint} C) Space travel D) Traffic fines",
            "question_type": "MULTIPLE_CHOICE",
            "correct_answer": "B",
        },
        {
            "question_text": f"[FILL] Complete the phrase: The key challenge in {topic} is ____.",
            "question_type": "FILL_IN_BLANK",
            "correct_answer": "coordination",
        },
        {
            "question_text": f"[MCQ] Which action was implemented first in the {topic} case? A) National reform B) Local pilot C) Public strike D) Import ban",
            "question_type": "MULTIPLE_CHOICE",
            "correct_answer": "B",
        },
        {
            "question_text": f"[FILL] Number mentioned in the passage: ____ percent improvement.",
            "question_type": "FILL_IN_BLANK",
            "correct_answer": "28",
        },
        {
            "question_text": f"[MCQ] Who benefited most from the {topic} initiative? A) Tourists B) Students C) Factory owners D) Investors",
            "question_type": "MULTIPLE_CHOICE",
            "correct_answer": "B",
        },
        {
            "question_text": f"[FILL] The speaker says the project lasted ____ months.",
            "question_type": "FILL_IN_BLANK",
            "correct_answer": "12",
        },
        {
            "question_text": f"[MCQ] Which limitation is highlighted? A) High setup cost B) Weather C) Language barrier D) Electricity shortage",
            "question_type": "MULTIPLE_CHOICE",
            "correct_answer": "A",
        },
        {
            "question_text": f"[FILL] The recommended long-term strategy is ____ planning.",
            "question_type": "FILL_IN_BLANK",
            "correct_answer": "integrated",
        },
        {
            "question_text": f"[MCQ] According to the passage, what should happen next? A) Immediate expansion B) Abandonment C) Controlled scaling D) Privatization",
            "question_type": "MULTIPLE_CHOICE",
            "correct_answer": "C",
        },
        {
            "question_text": f"[FILL] Final keyword from the conclusion: ____.",
            "question_type": "FILL_IN_BLANK",
            "correct_answer": "sustainability",
        },
    ]


def seed_ielts_data(db: Session):
    reading_exists = db.query(IELTS_Task).filter(IELTS_Task.type == "READING").count() >= 10
    listening_exists = db.query(IELTS_Task).filter(IELTS_Task.type == "LISTENING").count() >= 10
    writing_exists = db.query(IELTS_Task).filter(IELTS_Task.type == "WRITING").count() >= 10
    speaking_exists = db.query(IELTS_Task).filter(IELTS_Task.type == "SPEAKING").count() >= 10
    if reading_exists and listening_exists and writing_exists and speaking_exists:
        return

    reading_topics = [
        "Urban Farming", "Renewable Transport", "Library Digitization", "Ocean Cleanup",
        "Public Health Campaign", "Remote Villages Education", "Smart Water Systems",
        "Heritage Tourism", "AI in Agriculture", "Waste Sorting Policies"
    ]
    listening_topics = [
        "Campus Podcast: Time Management", "Radio Talk: City Buses", "Interview: Startup Mentor",
        "Lecture: Climate Goals", "Panel: Healthy Sleep", "Workshop: Career Planning",
        "Community News: Recycling", "Audio Guide: Museum Tour", "Debate: Remote Teams",
        "Seminar: Study Abroad"
    ]
    writing_topics = [
        "Governments should invest more in public transport than in roads.",
        "Online education is replacing traditional classrooms. Discuss both views.",
        "Some believe children should start learning foreign languages in primary school.",
        "The best way to improve public health is through regular exercise campaigns.",
        "Technology has made people less socially active.",
        "Universities should focus more on practical skills than theory.",
        "International tourism creates more benefits than problems.",
        "Large companies should support local communities through social projects.",
        "Working from home is better for employees and employers.",
        "Young people should spend a year traveling or volunteering before university.",
        "Art subjects are as important as science subjects in school."
    ]
    speaking_sets = [
        {"part1": "Hometown, daily routine, hobbies", "part2": "Describe a time you solved a problem", "part3": "How should schools teach problem-solving?"},
        {"part1": "Books, reading habits, libraries", "part2": "Describe a book that influenced you", "part3": "Will printed books disappear?"},
        {"part1": "Technology use, phone habits, apps", "part2": "Describe a useful app", "part3": "How does technology change communication?"},
        {"part1": "Food, cooking, eating out", "part2": "Describe a meal you enjoyed", "part3": "Should schools teach cooking?"},
        {"part1": "Sports, exercise, health", "part2": "Describe a sport event you watched", "part3": "Why do people stop exercising?"},
        {"part1": "Music, podcasts, concerts", "part2": "Describe a song with special meaning", "part3": "How does music affect mood?"},
        {"part1": "Travel, transport, commuting", "part2": "Describe a memorable trip", "part3": "How can cities reduce traffic?"},
        {"part1": "Work, study, goals", "part2": "Describe a skill you want to learn", "part3": "What skills will be important in future?"},
        {"part1": "Environment, recycling, habits", "part2": "Describe an eco-friendly action", "part3": "Who is responsible for climate action?"},
        {"part1": "Friends, social life, celebrations", "part2": "Describe a meaningful celebration", "part3": "How do traditions change over time?"},
        {"part1": "Media, news, social platforms", "part2": "Describe a useful news source", "part3": "Can media always be trusted?"}
    ]

    for idx, topic in enumerate(reading_topics, start=1):
        task = IELTS_Task(
            type="READING",
            title=f"Reading Test {idx}: {topic}",
            content=(
                f"This reading passage discusses {topic}. It outlines the background, pilot intervention, "
                "quantitative outcomes, stakeholder perspectives, and future recommendations. "
                "Candidates should identify key facts, infer implications, and understand author viewpoint."
            ),
            metadata_json=json.dumps({"time_limit_minutes": 60, "difficulty": "mixed", "module": "practice"}),
        )
        db.add(task)
        db.flush()
        for order, item in enumerate(build_objective_questions(topic, "community impact"), start=1):
            db.add(TaskQuestion(
                task_id=task.id,
                question_text=item["question_text"],
                question_type=item["question_type"],
                correct_answer=item["correct_answer"],
                question_order=order
            ))

    for idx, topic in enumerate(listening_topics, start=1):
        task = IELTS_Task(
            type="LISTENING",
            title=f"Listening Test {idx}: {topic}",
            content=f"Listen carefully to the recording about {topic} and answer all questions.",
            audio_url=f"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-{(idx % 16) + 1}.mp3",
            metadata_json=json.dumps({"time_limit_minutes": 40, "difficulty": "mixed", "module": "practice"}),
        )
        db.add(task)
        db.flush()
        for order, item in enumerate(build_objective_questions(topic, "listener strategy"), start=1):
            db.add(TaskQuestion(
                task_id=task.id,
                question_text=item["question_text"],
                question_type=item["question_type"],
                correct_answer=item["correct_answer"],
                question_order=order
            ))

    for idx, topic in enumerate(writing_topics, start=1):
        db.add(IELTS_Task(
            type="WRITING",
            title=f"Writing Task 2 Topic {idx}",
            content=f"{topic} Discuss both views and give your opinion. Write at least 250 words.",
            metadata_json=json.dumps({"time_limit_minutes": 40, "task_type": "task2"}),
        ))

    for idx, card in enumerate(speaking_sets, start=1):
        db.add(IELTS_Task(
            type="SPEAKING",
            title=f"Speaking Card Set {idx}",
            content=f"Part 1: {card['part1']}\nPart 2: {card['part2']}\nPart 3: {card['part3']}",
            metadata_json=json.dumps({"parts": card}),
        ))
    db.commit()

# Эндпоинты
@app.get("/")
def read_root():
    return {"message": "API is running"}

@app.get("/check-auth")
async def check_auth(user: User = Depends(get_current_user)):
    return {"status": "authenticated", "username": user.email, "role": user.role}

@app.get("/user/profile")
async def get_user_profile(user: User = Depends(get_current_user)):
    return {
        "email": user.email,
        "full_name": user.full_name,
        "subscription_status": user.subscription_status,
        "subscription_start": user.subscription_start,
        "subscription_end": user.subscription_end,
        "date_joined": user.date_joined,
        "role": user.role
    }

@app.get("/admin/users")
async def get_all_users(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = db.query(User).all()
    return [
        {
            "user_id": u.user_id,
            "email": u.email,
            "full_name": u.full_name,
            "subscription_status": u.subscription_status,
            "role": u.role,
            "date_joined": u.date_joined
        }
        for u in users
    ]

@app.post("/admin/users/{user_id}")
async def update_user(
    user_id: int,
    full_name: Optional[str] = Form(None),
    subscription_status: Optional[str] = Form(None),
    role: Optional[str] = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    target_user = db.query(User).filter(User.user_id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if full_name:
        target_user.full_name = full_name
    if subscription_status:
        target_user.subscription_status = subscription_status
    if role:
        target_user.role = role
    
    db.commit()
    return {"message": "User updated successfully"}

@app.delete("/admin/users/{user_id}")
async def delete_user(
    user_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    target_user = db.query(User).filter(User.user_id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db.delete(target_user)
    db.commit()
    return {"message": "User deleted successfully"}

@app.get("/messages")
async def get_messages(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    messages = db.query(Message).filter(
        or_(Message.sender_id == user.user_id, Message.receiver_id == user.user_id)
    ).order_by(Message.created_at.desc()).limit(50).all()
    
    return [
        {
            "message_id": m.message_id,
            "sender_id": m.sender_id,
            "sender_email": m.sender.email,
            "receiver_id": m.receiver_id,
            "receiver_email": m.receiver.email,
            "content": m.content,
            "created_at": m.created_at,
            "is_read": m.is_read
        }
        for m in messages
    ]

@app.post("/messages")
async def send_message(
    receiver_email: str = Form(...),
    content: str = Form(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    receiver = db.query(User).filter(User.email == receiver_email).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    
    message = Message(
        sender_id=user.user_id,
        receiver_id=receiver.user_id,
        content=content
    )
    
    # Создаем уведомление для получателя
    notification = Notification(
        user_id=receiver.user_id,
        type="message",
        title=f"New message from {user.email}",
        content=f"You have a new message: {content[:50]}..."
    )
    
    db.add(message)
    db.add(notification)
    db.commit()
    
    return {"message": "Message sent successfully"}

@app.get("/notifications")
async def get_notifications(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notifications = db.query(Notification).filter(
        Notification.user_id == user.user_id
    ).order_by(Notification.created_at.desc()).all()
    
    return [
        {
            "notification_id": n.notification_id,
            "type": n.type,
            "title": n.title,
            "content": n.content,
            "is_read": n.is_read,
            "created_at": n.created_at
        }
        for n in notifications
    ]

@app.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notification = db.query(Notification).filter(
        Notification.notification_id == notification_id,
        Notification.user_id == user.user_id
    ).first()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    notification.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}

@app.get("/progress")
async def get_progress(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    progress = db.query(ProgressTracking).filter(
        ProgressTracking.user_id == user.user_id
    ).order_by(ProgressTracking.date_completed.desc()).limit(20).all()
    
    return [
        {
            "progress_id": p.progress_id,
            "exercise_type": p.exercise_type,
            "score": float(p.score) if p.score else None,
            "duration_minutes": p.duration_minutes,
            "date_completed": p.date_completed,
            "feedback": p.feedback
        }
        for p in progress
    ]

@app.get("/search")
async def search(
    query: str = Query(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Поиск пользователей
    users = db.query(User).filter(
        or_(
            User.email.ilike(f"%{query}%"),
            User.full_name.ilike(f"%{query}%")
        )
    ).limit(10).all()
    
    # Поиск сообщений
    messages = db.query(Message).filter(
        Message.content.ilike(f"%{query}%"),
        or_(Message.sender_id == user.user_id, Message.receiver_id == user.user_id)
    ).limit(10).all()
    
    # Поиск результатов прогресса
    progress = db.query(ProgressTracking).filter(
        ProgressTracking.user_id == user.user_id,
        or_(
            ProgressTracking.exercise_type.ilike(f"%{query}%"),
            ProgressTracking.feedback.ilike(f"%{query}%")
        )
    ).limit(10).all()
    
    return {
        "users": [
            {
                "user_id": u.user_id,
                "email": u.email,
                "full_name": u.full_name
            }
            for u in users
        ],
        "messages": [
            {
                "message_id": m.message_id,
                "content": m.content[:100] + "..." if len(m.content) > 100 else m.content,
                "created_at": m.created_at
            }
            for m in messages
        ],
        "progress": [
            {
                "progress_id": p.progress_id,
                "exercise_type": p.exercise_type,
                "score": float(p.score) if p.score else None,
                "date_completed": p.date_completed
            }
            for p in progress
        ]
    }

@app.get("/translations/{language}")
async def get_translations(language: str, db: Session = Depends(get_db)):
    translations = db.query(Translation).all()
    
    result = {}
    for t in translations:
        if language == 'ru':
            result[t.key] = t.ru
        elif language == 'kk':
            result[t.key] = t.kk
        else:
            result[t.key] = t.en
    
    return result


@app.get("/ielts/tasks")
async def get_ielts_tasks(
    module_type: Optional[str] = Query(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(IELTS_Task)
    if module_type:
        query = query.filter(IELTS_Task.type == module_type.upper())
    tasks = query.order_by(IELTS_Task.id.asc()).all()
    return [serialize_task(task) for task in tasks]


@app.get("/ielts/tasks/status")
async def get_ielts_tasks_status(
    module_type: str = Query(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tasks = db.query(IELTS_Task).filter(IELTS_Task.type == module_type.upper()).order_by(IELTS_Task.id.asc()).all()
    statuses = []
    for task in tasks:
        attempted = (
            db.query(UserAttempt)
            .filter(UserAttempt.user_id == user.user_id, UserAttempt.task_id == task.id)
            .first()
            is not None
        )
        statuses.append({
            "id": task.id,
            "title": task.title,
            "type": task.type,
            "attempted": attempted,
        })
    return statuses


@app.get("/ielts/tasks/{task_id}")
async def get_ielts_task(
    task_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(IELTS_Task).filter(IELTS_Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return serialize_task(task)


@app.get("/ielts/exam-mode")
async def get_exam_mode_pack(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reading = db.query(IELTS_Task).filter(IELTS_Task.type == "READING").order_by(IELTS_Task.id.asc()).first()
    listening = db.query(IELTS_Task).filter(IELTS_Task.type == "LISTENING").order_by(IELTS_Task.id.asc()).first()
    writing = db.query(IELTS_Task).filter(IELTS_Task.type == "WRITING").order_by(IELTS_Task.id.asc()).first()
    return {
        "sequence": [
            {"module": "SPEAKING", "route": "/evaluator"},
            {"module": "LISTENING", "task_id": listening.id if listening else None},
            {"module": "READING", "task_id": reading.id if reading else None},
            {"module": "WRITING", "task_id": writing.id if writing else None},
        ]
    }


@app.post("/ielts/writing/submit")
async def submit_writing_attempt(
    payload: WritingSubmitDTO,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.essay_text.strip():
        raise HTTPException(status_code=400, detail="Essay text is required")

    custom_q = (payload.custom_question or "").strip()
    if custom_q:
        if len(custom_q) < 15:
            raise HTTPException(status_code=400, detail="custom_question must be at least 15 characters")
        task = db.query(IELTS_Task).filter(IELTS_Task.type == "WRITING").order_by(IELTS_Task.id.asc()).first()
        if not task:
            raise HTTPException(status_code=404, detail="No writing tasks configured")
        task_prompt = custom_q
        answers_extra = json.dumps({"custom_question": custom_q})
    elif payload.task_id is not None:
        task = db.query(IELTS_Task).filter(IELTS_Task.id == payload.task_id, IELTS_Task.type == "WRITING").first()
        if not task:
            raise HTTPException(status_code=404, detail="Writing task not found")
        task_prompt = f"{task.title}\n\n{task.content}"
        answers_extra = None
    else:
        raise HTTPException(status_code=400, detail="Provide task_id or custom_question")

    gemini_result = grade_writing_with_gemini(payload.essay_text, task_prompt=task_prompt)
    score = float(gemini_result.get("band_score", 0))

    attempt = UserAttempt(
        user_id=user.user_id,
        task_id=task.id,
        score=score,
        feedback=json.dumps(gemini_result),
        response_text=payload.essay_text,
        answers_json=answers_extra,
        completion_date=datetime.utcnow(),
    )
    db.add(attempt)

    progress = ProgressTracking(
        user_id=user.user_id,
        exercise_type="writing_evaluation",
        score=score,
        duration_minutes=payload.duration_minutes,
        feedback=json.dumps(gemini_result),
    )
    db.add(progress)
    db.commit()

    return {
        "attempt_id": attempt.id,
        "band_score": score,
        "detailed_feedback": gemini_result.get("detailed_feedback", {}),
        "sample_answer": gemini_result.get("sample_answer", ""),
        "formatted_feedback": gemini_result.get("formatted_feedback", "")
    }


@app.post("/ielts/tasks/{task_id}/submit")
async def submit_objective_attempt(
    task_id: int,
    payload: ObjectiveSubmitDTO,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(IELTS_Task).filter(IELTS_Task.id == task_id).first()
    if not task or task.type not in ["READING", "LISTENING"]:
        raise HTTPException(status_code=404, detail="Objective task not found")

    question_map = {q.id: q for q in task.questions}
    correct_count = 0
    detailed = []

    for answer in payload.answers:
        question = question_map.get(answer.question_id)
        if not question:
            continue
        is_correct = normalize_answer(answer.answer) == normalize_answer(question.correct_answer)
        if is_correct:
            correct_count += 1
        detailed.append({
            "question_id": question.id,
            "question_text": question.question_text,
            "your_answer": answer.answer,
            "correct_answer": question.correct_answer,
            "is_correct": is_correct,
        })

    scaled_correct = round((correct_count / max(len(question_map), 1)) * 40)
    band_score = ielts_band_from_correct(scaled_correct)
    feedback = {
        "raw_correct": correct_count,
        "total_questions": len(question_map),
        "scaled_correct_out_of_40": scaled_correct,
        "band_score": band_score,
        "details": detailed,
    }

    attempt = UserAttempt(
        user_id=user.user_id,
        task_id=task.id,
        score=band_score,
        feedback=json.dumps(feedback),
        answers_json=json.dumps([a.model_dump() for a in payload.answers]),
        completion_date=datetime.utcnow(),
    )
    db.add(attempt)

    progress = ProgressTracking(
        user_id=user.user_id,
        exercise_type=f"{task.type.lower()}_evaluation",
        score=band_score,
        duration_minutes=60 if task.type == "READING" else 40,
        feedback=json.dumps(feedback),
    )
    db.add(progress)
    db.commit()

    return {"attempt_id": attempt.id, **feedback}


@app.get("/ielts/tasks/{task_id}/review")
async def review_task_answers(
    task_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(IELTS_Task).filter(IELTS_Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    attempt = (
        db.query(UserAttempt)
        .filter(UserAttempt.user_id == user.user_id, UserAttempt.task_id == task_id)
        .order_by(UserAttempt.completion_date.desc())
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=403, detail="Review available only after test completion")

    return {
        "task_id": task_id,
        "answers": [
            {
                "question_id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "correct_answer": q.correct_answer,
            }
            for q in sorted(task.questions, key=lambda x: x.question_order)
        ],
    }

def evaluate_transcript_with_gemini(transcript: str):
    """
    Отправляет текст в Google Gemini API и получает оценку IELTS.
    """
    if not GEMINI_API_KEY:
        return {"error": "API-ключ Gemini отсутствует"}
    
    url = f"{GEMINI_API_URL}?key={GEMINI_API_KEY}"
    headers = {"Content-Type": "application/json"}
    
    prompt = (
        "Ты - эксперт по оценке IELTS Speaking. "
        "Проанализируй текст по следующим критериям IELTS: "
        "1. Грамматика (grammar) от 1 до 9\n"
        "2. Лексический запас (vocabulary) от 1 до 9\n"
        "3. Связность (coherence) от 1 до 9\n"
        "4. Связующие элементы (cohesion) от 1 до 9\n"
        "5. Соответствие заданию (task response) от 1 до 9\n"
        "6. Общий балл (overall) от 1 до 9\n"
        "Ответ должен быть в формате JSON без лишнего текста. Пример:\n"
        "{"
        " \"grammar\": 7.5,"
        " \"vocabulary\": 8.0,"
        " \"coherence\": 7.0,"
        " \"cohesion\": 6.5,"
        " \"task_response\": 7.5,"
        " \"overall\": 7.3"
        "}\n\n"
        f"Текст для оценки:\n{transcript}"
    )
    
    data = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}]
    }
    
    try:
        response = requests.post(url, headers=headers, json=data, timeout=30)
        print(">>> GEMINI STATUS:", response.status_code)
        print(">>> GEMINI RAW RESPONSE:", response.text)
        response.raise_for_status()
        
        result = response.json()
        if "candidates" in result and len(result["candidates"]) > 0:
            gemini_response = result["candidates"][0]["content"]["parts"][0]["text"]
        else:
            return {"error": "Пустой ответ от Gemini"}
        
        cleaned_response = re.sub(r'```json\n|\n```', '', gemini_response.strip())
        try:
            gemini_json = json.loads(cleaned_response)
            
            # Сохраняем результат оценки в базу данных
            db = SessionLocal()
            try:
                # Для сохранения в прогресс нужно получить user_id из контекста
                # В этом месте мы пока просто парсим JSON
                pass
            finally:
                db.close()
                
            return gemini_json
        except json.JSONDecodeError:
            gemini_json = {"gemini_error": gemini_response}
            return gemini_json
    except requests.exceptions.RequestException as e:
        return {"error": f"Ошибка при вызове Gemini API: {str(e)}"}

@app.post("/upload-audio")
async def upload_audio(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    1️⃣ Распознаем текст через Google Speech-to-Text
    2️⃣ Оцениваем текст через Gemini API
    3️⃣ Сохраняем результат в прогресс
    """
    content = await file.read()
    
    try:
        client = speech.SpeechClient.from_service_account_json("service-account-key.json")
        audio = speech.RecognitionAudio(content=content)
        config = speech.RecognitionConfig(
            encoding=speech.RecognitionConfig.AudioEncoding.ENCODING_UNSPECIFIED,
            language_code="en-US",
        )
        
        response = client.recognize(config=config, audio=audio)
        transcript = " ".join([result.alternatives[0].transcript for result in response.results])
        
        if not transcript:
            return {"error": "Google STT не смог распознать текст"}
        
    except Exception as e:
        return {"error": f"Ошибка при транскрипции аудио: {str(e)}"}
    
    gemini_evaluation = evaluate_transcript_with_gemini(transcript)
    
    # Сохраняем результат в прогресс
    if "error" not in gemini_evaluation:
        progress = ProgressTracking(
            user_id=user.user_id,
            exercise_type="speaking_evaluation",
            score=gemini_evaluation.get("overall", 0),
            duration_minutes=1,  # Примерное время
            feedback=json.dumps(gemini_evaluation)
        )
        db.add(progress)
        db.commit()
    
    return {
        "transcript": transcript,
        "gemini_evaluation": gemini_evaluation
    }