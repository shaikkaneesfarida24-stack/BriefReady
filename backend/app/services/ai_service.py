
import json
import urllib.request
import urllib.error
import socket
import re

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
MODEL_NAME = "qwen2.5:1.5b"

ollama_opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({})
)


def normalize(text):
    return re.sub(
        r"[^a-z0-9]+",
        " ",
        text.lower()
    ).strip()


def clean_list(items):
    """Remove empty and duplicate entries."""
    cleaned = []
    seen = set()

    for item in items:
        if not isinstance(item, str):
            continue

        item = item.strip()
        key = normalize(item)

        if item and key and key not in seen:
            cleaned.append(item)
            seen.add(key)

    return cleaned


def analyze_request(request_text: str) -> dict:

    if not request_text or len(request_text.strip()) < 10:
        raise ValueError("Please provide at least 10 characters.")

    prompt = f"""
You are BriefReady, an expert software requirements analyst.

Analyze the client request carefully and create a structured
software project brief.

CLIENT REQUEST:
{json.dumps(request_text)}

Return exactly one JSON object with these fields:

{{
  "confirmed_requirements": [],
  "unclear_requirements": [],
  "missing_requirements": [],
  "client_questions": [],
  "completeness_score": 0
}}

CLASSIFICATION RULES:

1. CONFIRMED REQUIREMENTS
Include every feature, function, user role, and quality
explicitly requested by the client.

Examples:
- Student login
- Online registration
- Mobile-friendly design
- Secure platform
- Faculty dashboard

An explicitly requested feature must NEVER be classified as missing.

2. UNCLEAR REQUIREMENTS
Use this category only when the client has mentioned something
but its meaning or expected behavior is ambiguous.

Example:
Client says: "The system should generate reports."

Unclear detail:
"What information should the reports contain?"

Do not put technology choices, hosting choices, or backup
preferences here unless the client has explicitly mentioned
them ambiguously.

3. MISSING REQUIREMENTS
Include important project decisions that the client has not
specified.

Examples:
- Preferred technology stack
- Hosting solution
- Data backup strategy
- Detailed user permissions
- Notification delivery method

Do not invent unnecessary requirements.

Do not request separate mobile or desktop applications
when the client only asks for a system that works on
mobile phones and computers.

4. CLIENT QUESTIONS
Generate useful questions based on unclear and missing details.

Rules:
- Each question must be relevant to the project.
- Do not repeat questions.
- Do not ask whether an explicitly requested feature is needed.
- Do not ask the same question in different words.
- Do not ask unnecessary questions.
- Prefer specific questions that help the client make decisions.

5. COMPLETENESS SCORE

Calculate a score from 0 to 100 using this rubric:

- Requirement clarity: 30 points
- User roles and permissions: 20 points
- Main workflows and functionality: 20 points
- Quality expectations and constraints: 15 points
- Technical and deployment details: 15 points

Give credit only for details actually specified.

Do not automatically give 100 to a request with many features
but important unspecified details.

6. FINAL RULES

- Preserve the client's original meaning.
- Avoid duplicate requirements.
- Use professional, simple English.
- Return valid JSON only.
- Do not include Markdown.
- Do not include explanations outside JSON.

Analyze the client request now.
"""

    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "format": "json",
        "options": {
            "temperature": 0.1
        }
    }

    req = urllib.request.Request(
        OLLAMA_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with ollama_opener.open(req, timeout=180) as response:
            api_result = json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.HTTPError as error:
        details = error.read().decode(
            "utf-8",
            errors="replace"
        )

        raise RuntimeError(
            f"Ollama HTTP {error.code}: {details}"
        ) from error

    except (
        urllib.error.URLError,
        socket.timeout,
        TimeoutError
    ) as error:

        raise RuntimeError(
            f"Ollama connection failed: {error}"
        ) from error

    try:
        result = json.loads(api_result["response"])

    except (
        KeyError,
        json.JSONDecodeError,
        TypeError
    ) as error:

        raise ValueError(
            f"Invalid AI JSON response: {error}"
        ) from error

    required_fields = [
        "confirmed_requirements",
        "unclear_requirements",
        "missing_requirements",
        "client_questions",
        "completeness_score"
    ]

    for field in required_fields:
        if field not in result:
            raise ValueError(f"Missing field: {field}")

    list_fields = required_fields[:4]

    for field in list_fields:

        if not isinstance(result[field], list):
            raise ValueError(f"Invalid list: {field}")

        if not all(
            isinstance(item, str)
            for item in result[field]
        ):
            raise ValueError(f"Invalid text items: {field}")

        result[field] = clean_list(result[field])

    # Prevent exact duplicate classifications.
    confirmed_keys = {
        normalize(item)
        for item in result["confirmed_requirements"]
    }

    unclear_keys = {
        normalize(item)
        for item in result["unclear_requirements"]
    }

    result["unclear_requirements"] = [
        item for item in result["unclear_requirements"]
        if normalize(item) not in confirmed_keys
    ]

    result["missing_requirements"] = [
        item for item in result["missing_requirements"]
        if normalize(item) not in confirmed_keys
        and normalize(item) not in unclear_keys
    ]

    # Validate completeness score.
    try:
        score = float(result["completeness_score"])

    except (TypeError, ValueError) as error:
        raise ValueError(
            "Invalid completeness score."
        ) from error

    if not 0 <= score <= 100:
        raise ValueError(
            "Completeness score must be between 0 and 100."
        )

    result["completeness_score"] = round(score, 1)

    return result
