"""Puts the content of reading.json, listening.json and writing*.json into the IELTS tasks.

Run from the project root:
    py -3.12 -m backend.content.load_content          check the files, change nothing
    py -3.12 -m backend.content.load_content --apply  write to the database

Existing tasks and questions are updated in place, so their ids and earlier attempts stay valid.
Missing ones are added. Extra ones are removed only if nobody has attempted them.
"""
import json
import re
import sys
from pathlib import Path

from backend.database import IELTS_Task, SessionLocal, TaskQuestion, UserAttempt

HERE = Path(__file__).parent
AUDIO = HERE.parent.parent / "frontend" / "public" / "audio"
TFNG = ["TRUE", "FALSE", "NOT GIVEN"]
LETTERS = "ABCDEFGH"


def build(question, paragraphs):
    """Returns (text, type, correct answer) in the format the app understands."""
    kind, text = question[0], question[1]
    if kind == "gap":
        return f"[FILL] {text}", "FILL_IN_BLANK", question[2]
    if kind == "para":
        text, options, answer = f"Which paragraph mentions {text}?", [f"Paragraph {LETTERS[i]}" for i in range(paragraphs)], LETTERS.index(question[2])
    elif kind == "tfng":
        options, answer = TFNG, TFNG.index(question[2])
    else:
        options, answer = question[2], question[3]
    listed = " ".join(f"{LETTERS[i]}) {o}" for i, o in enumerate(options))
    return f"[MCQ] {text} {listed}", "MULTIPLE_CHOICE", LETTERS[answer]


def load(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def collect():
    reading, listening = load("reading.json"), load("listening.json")
    essays, reports = load("writing.json"), load("writing_task1.json")
    items = {"READING": [], "LISTENING": [], "WRITING": []}
    for r in reading:
        items["READING"].append({
            "title": r["title"], "content": "\n\n".join(r["paragraphs"]), "audio": None,
            "meta": {"time_limit_minutes": 20, "passage": 3 if r.get("last") else 1},
            "questions": [build(q, len(r["paragraphs"])) for q in r["questions"]],
        })
    for x in listening:
        items["LISTENING"].append({
            "title": x["title"], "content": "\n\n".join(f"{who}: {text}" for who, text in x["lines"]), "audio": f"/audio/{x['id']}.mp3",
            "meta": {"time_limit_minutes": 10, "section": x["section"], "instructions": x["about"]},
            "questions": [build(q, 0) for q in x["questions"]],
        })
    for w in essays:
        items["WRITING"].append({"title": w["title"], "content": w["content"], "audio": None, "meta": {"time_limit_minutes": 40, "task": 2}, "questions": []})
    for w in reports:
        items["WRITING"].append({"title": w["title"], "content": w["content"], "audio": None, "meta": {"time_limit_minutes": 20, "task": 1, "chart": w["chart"]}, "questions": []})

    problems = []
    for r in reading:
        body = " ".join(r["paragraphs"])
        want = 14 if r.get("last") else 13
        if len(r["questions"]) != want:
            problems.append(f"{r['title']}: {len(r['questions'])} questions instead of {want}")
        for q in r["questions"]:
            if q[0] == "gap" and not re.search(rf"\b{re.escape(q[2])}\b", body, re.I):
                problems.append(f"{r['title']}: '{q[2]}' is not in the text")
    for x in listening:
        spoken = " ".join(text for _, text in x["lines"]).lower()
        if len(x["questions"]) != 10:
            problems.append(f"{x['id']}: {len(x['questions'])} questions")
        if not (AUDIO / f"{x['id']}.mp3").exists():
            problems.append(f"{x['id']}: no recording, run build_audio.py")
        if {who for who, _ in x["lines"]} != set(x["voices"]):
            problems.append(f"{x['id']}: speakers and voices differ")
        for q in x["questions"]:
            words = [a.lower() for a in q[2].split("|")] if q[0] == "gap" else []
            if words and not any(a in spoken for a in words) and x["id"] + q[2] not in SPELLED:
                problems.append(f"{x['id']}: '{q[2]}' is not said")
    for kind in items:
        for item in items[kind]:
            for text, _, answer in item["questions"]:
                if text.startswith("[MCQ]") and f"{answer})" not in text:
                    problems.append(f"{item['title']}: no option {answer} in '{text}'")
    for w in reports:
        chart = w["chart"]
        for row in chart.get("series", []) + chart.get("rows", []):
            if len(row["values"]) != len(chart["x"]):
                problems.append(f"{w['title']}: {row['name']} has {len(row['values'])} values for {len(chart['x'])} points")
        if chart["type"] == "stack" and any(sum(s["values"][i] for s in chart["series"]) != 100 for i in range(len(chart["x"]))):
            problems.append(f"{w['title']}: shares do not add up to 100")
    return items, problems


# Spelled out in the recording, so the answer itself is not in the script.
SPELLED = {"sports900482|900 482", "waste214"}


def sync(db, kind, items):
    rows = db.query(IELTS_Task).filter(IELTS_Task.type == kind).order_by(IELTS_Task.id).all()
    for extra in rows[len(items):]:
        if db.query(UserAttempt).filter(UserAttempt.task_id == extra.id).first():
            raise SystemExit(f"{kind} task {extra.id} is not in the files but has attempts, stopping")
        db.delete(extra)
    added = 0
    for i, item in enumerate(items):
        if i < len(rows):
            task = rows[i]
        else:
            task = IELTS_Task(type=kind, title="", content="")
            db.add(task)
            added += 1
        task.title, task.content, task.audio_url = item["title"], item["content"], item["audio"]
        task.metadata_json = json.dumps(item["meta"], ensure_ascii=False)
        db.flush()
        old = sorted(task.questions, key=lambda q: q.question_order)
        for q in old[len(item["questions"]):]:
            task.questions.remove(q)
        for n, (text, qtype, answer) in enumerate(item["questions"], 1):
            row = old[n - 1] if n <= len(old) else TaskQuestion(question_text="", question_type="", correct_answer="")
            if n > len(old):
                task.questions.append(row)
            row.question_text, row.question_type, row.correct_answer, row.question_order = text, qtype, answer, n
    return f"{kind}: {len(items)} tasks ({added} new, {max(0, len(rows) - len(items))} removed), {sum(len(i['questions']) for i in items)} questions"


def main(apply):
    items, problems = collect()
    for p in problems:
        print("PROBLEM", p)
    if problems:
        return 1
    db = SessionLocal()
    try:
        for line in [sync(db, kind, items[kind]) for kind in items]:
            print(line)
        if apply:
            db.commit()
            print("saved")
        else:
            print("files are fine, nothing was changed, add --apply")
        return 0
    finally:
        db.rollback()
        db.close()


if __name__ == "__main__":
    sys.exit(main("--apply" in sys.argv))
