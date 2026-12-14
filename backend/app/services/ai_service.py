
import time
import os
import json
import urllib.request
import urllib.error
import socket
import re

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL_NAME = "gemini-3.1-flash-lite"

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/interactions"
)

gemini_opener = urllib.request.build_opener(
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

    if not GEMINI_API_KEY:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured on the backend."
        )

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

An explicitly requested feature must NEVER be classified as missing.

2. UNCLEAR REQUIREMENTS
Use this category only when the client has mentioned something
but its meaning or expected behavior is ambiguous.

Do not put technology choices, hosting choices, or backup
preferences here unless the client has explicitly mentioned
them ambiguously.

3. MISSING REQUIREMENTS
Include important project decisions that the client has not specified.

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
        "input": prompt,
        "store": False,
        "generation_config": {
            "thinking_level": "medium"
        },
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": {
                "type": "object",
                "properties": {
                    "confirmed_requirements": {
                        "type": "array",
                        "items": {"type": "string"}
                    },
                    "unclear_requirements": {
                        "type": "array",
                        "items": {"type": "string"}
                    },
                    "missing_requirements": {
                        "type": "array",
                        "items": {"type": "string"}
                    },
                    "client_questions": {
                        "type": "array",
                        "items": {"type": "string"}
                    },
                    "completeness_score": {
                        "type": "number"
                    }
                },
                "required": [
                    "confirmed_requirements",
                    "unclear_requirements",
                    "missing_requirements",
                    "client_questions",
                    "completeness_score"
                ]
            }
        }
    }

    # Retry temporary Gemini API failures up to 3 times.
    api_result = None

    for attempt in range(3):

        req = urllib.request.Request(
            GEMINI_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_API_KEY,
                "Api-Revision": "2026-05-20"
            },
            method="POST"
        )

        try:
            with gemini_opener.open(req, timeout=180) as response:
                raw_response = response.read().decode("utf-8")

            api_result = json.loads(raw_response)
            break

        except urllib.error.HTTPError as error:

            details = error.read().decode(
                "utf-8",
                errors="replace"
            )

            try:
                error_data = json.loads(details)
                message = error_data.get(
                    "error", {}
                ).get("message", details)
            except (json.JSONDecodeError, AttributeError):
                message = details[:500]

            retryable_codes = (429, 500, 502, 503, 504)

            if error.code in retryable_codes and attempt < 2:

                wait_seconds = 2 ** (attempt + 1)

                print(
                    f"Gemini HTTP {error.code}. "
                    f"Attempt {attempt + 1} failed. "
                    f"Retrying in {wait_seconds} seconds."
                )

                time.sleep(wait_seconds)
                continue

            raise RuntimeError(
                f"Gemini API HTTP {error.code}: {message}"
            ) from error

        except (
            urllib.error.URLError,
            socket.timeout,
            TimeoutError
        ) as error:

            if attempt < 2:

                wait_seconds = 2 ** (attempt + 1)

                print(
                    f"Gemini connection failed. "
                    f"Retrying in {wait_seconds} seconds."
                )

                time.sleep(wait_seconds)
                continue

            raise RuntimeError(
                f"Gemini connection failed: {error}"
            ) from error

        except json.JSONDecodeError as error:

            raise RuntimeError(
                "Gemini returned an invalid API response."
            ) from error

    if api_result is None:
        raise RuntimeError(
            "Gemini analysis could not be completed."
        )

    # Extract generated text from the Interactions API response.
    text_parts = []

    for step in api_result.get("steps", []):

        if not isinstance(step, dict):
            continue

        if step.get("type") != "model_output":
            continue

        for part in step.get("content", []):

            if (
                isinstance(part, dict)
                and part.get("type") == "text"
                and isinstance(part.get("text"), str)
            ):
                text_parts.append(part["text"])

    response_text = "\n".join(text_parts).strip()

    if not response_text:
        raise RuntimeError(
            "Gemini returned no analysis text. "
            f"Response status: {api_result.get('status', 'unknown')}"
        )

    try:
        result = json.loads(response_text)

    except json.JSONDecodeError as error:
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

    # Prevent duplicate classifications.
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

def chat_with_briefready(prompt: str) -> str:
    """Send a chat prompt to the existing Gemini model."""

    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    payload = {
        "model": MODEL_NAME,
        "input": prompt,
        "store": False,
        "generation_config": {
            "thinking_level": "low"
        }
    }

    req = urllib.request.Request(
        GEMINI_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": GEMINI_API_KEY,
            "Api-Revision": "2026-05-20"
        },
        method="POST"
    )

    try:
        with gemini_opener.open(req, timeout=90) as response:
            api_result = json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.HTTPError as error:
        details = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            f"Gemini API error ({error.code}): {details[:500]}"
        ) from error

    except (urllib.error.URLError, socket.timeout, TimeoutError) as error:
        raise RuntimeError(
            f"Gemini connection failed: {error}"
        ) from error

    text_parts = []

    for step in api_result.get("steps", []):
        if not isinstance(step, dict):
            continue

        if step.get("type") != "model_output":
            continue

        for part in step.get("content", []):
            if (
                isinstance(part, dict)
                and part.get("type") == "text"
                and isinstance(part.get("text"), str)
            ):
                text_parts.append(part["text"])

    answer = "\n".join(text_parts).strip()

    if not answer:
        raise RuntimeError("Gemini returned an empty response.")

    return answer
