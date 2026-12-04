"""Small client for the Gemini API (generateContent with structured JSON output).

Settings in backend/.env:
    GEMINI_API_KEY   key from https://aistudio.google.com/apikey
    GEMINI_MODEL     optional, gemini-3.8-flash by default
"""
import json
import os
import re
import time
from typing import Dict, List

import requests

DEFAULT_MODEL = "gemini-3.8-flash"
FALLBACK_MODELS = "gemini-3.6-flash"
BASE_URL = "https://generativelanguage.googleapis.com/v1beta"

# What the user sees is decided by this code; the HTTP status goes with it.
STATUS = {"not_configured": 503, "bad_key": 503, "bad_model": 503, "quota": 429, "blocked": 422, "unavailable": 502}


class GeminiError(Exception):
    def __init__(self, code: str, detail: str = ""):
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code = code
        self.status = STATUS[code]


def api_key() -> str:
    return (os.getenv("GEMINI_API_KEY") or "").strip()


def configured() -> bool:
    """A real key is longer than any placeholder left in .env."""
    return len(api_key()) >= 30


def _models() -> List[str]:
    """The chosen model first, then fallbacks for when it is overloaded (free-tier models often are)."""
    first = os.getenv("GEMINI_MODEL") or DEFAULT_MODEL
    rest = [m.strip() for m in os.getenv("GEMINI_FALLBACK_MODELS", FALLBACK_MODELS).split(",") if m.strip()]
    return [first] + [m for m in rest if m != first]


def _post(payload: Dict, timeout: int, model: str) -> requests.Response:
    base = os.getenv("GEMINI_BASE_URL", BASE_URL)
    # The key goes in a header: in the address it would end up in logs and error messages.
    return requests.post(f"{base}/models/{model}:generateContent", headers={"x-goog-api-key": api_key()}, json=payload, timeout=timeout)


def _message(response: requests.Response) -> str:
    try:
        return str(response.json().get("error", {}).get("message", ""))[:300]
    except (ValueError, AttributeError):
        return response.text[:300]


def _send(payload: Dict, timeout: int) -> requests.Response:
    """Per model: one retry when it is overloaded or the connection drops; a timeout moves on at once.
    Then the next model. Returns the last overloaded answer if every model is busy."""
    busy, error = None, GeminiError("unavailable")
    for model in _models():
        for attempt in (1, 2):
            try:
                response = _post(payload, timeout, model)
            except requests.exceptions.Timeout:
                error = GeminiError("unavailable", f"timeout ({model})")
                break
            except requests.exceptions.RequestException as e:
                error = GeminiError("unavailable", type(e).__name__)
            else:
                if response.status_code not in (500, 502, 503, 504):
                    return response
                busy = response
            if attempt == 1:
                time.sleep(1.5)
    if busy is not None:
        return busy
    raise error


def generate_json(parts: List[Dict], schema: Dict, timeout: int = 90) -> Dict:
    if not configured():
        raise GeminiError("not_configured")

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {"responseFormat": {"text": {"mimeType": "APPLICATION_JSON", "schema": schema}}},
    }
    response = _send(payload, timeout)
    if response.status_code == 400 and re.search(r"responseFormat|response_format|Unknown name", _message(response)):
        # Older API versions take the schema in another field.
        payload["generationConfig"] = {"responseMimeType": "application/json", "responseJsonSchema": schema}
        response = _send(payload, timeout)

    if response.status_code != 200:
        message = _message(response)
        if response.status_code in (401, 403) or "API key" in message:
            raise GeminiError("bad_key", message)
        if response.status_code == 404:
            raise GeminiError("bad_model", message)
        if response.status_code in (402, 429):
            # 402: the project's prepaid credits are used up; to the learner it is the same as a spent limit.
            raise GeminiError("quota", message)
        raise GeminiError("unavailable", f"{response.status_code} {message}")

    try:
        data = response.json()
    except ValueError:
        raise GeminiError("unavailable", "answer is not JSON")
    if data.get("promptFeedback", {}).get("blockReason"):
        raise GeminiError("blocked", data["promptFeedback"]["blockReason"])
    candidate = (data.get("candidates") or [{}])[0]
    reason = candidate.get("finishReason")
    if reason in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"):
        raise GeminiError("blocked", reason)
    text = "".join(p.get("text", "") for p in candidate.get("content", {}).get("parts", []) if not p.get("thought"))
    try:
        result = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip()))
    except ValueError:
        raise GeminiError("unavailable", f"unreadable answer, finishReason {reason}")
    if not isinstance(result, dict):
        raise GeminiError("unavailable", "answer is not an object")
    return result
