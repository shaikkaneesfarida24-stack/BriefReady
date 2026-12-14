import json

from app.services import ai_service as base


def call_gemini(prompt: str, schema: dict) -> dict:
    """Send one prompt to Gemini and return the parsed JSON answer."""
    if not base.GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not set.")

    payload = {
        "model": base.MODEL_NAME,
        "input": prompt,
        "store": False,
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": schema,
        },
    }
    req = base.urllib.request.Request(
        base.GEMINI_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": base.GEMINI_API_KEY,
            "Api-Revision": "2026-05-20",
        },
        method="POST",
    )
    with base.gemini_opener.open(req, timeout=120) as response:
        data = json.loads(response.read().decode("utf-8"))

    text = "\n".join(
        part["text"]
        for step in data.get("steps", [])
        if isinstance(step, dict) and step.get("type") == "model_output"
        for part in step.get("content", [])
        if isinstance(part, dict) and part.get("type") == "text"
    ).strip()
    return json.loads(text)


def chat_about_brief(question: str, context: str) -> dict:
    prompt = f"""You are BriefReady Clarity Chat, a helpful requirements analyst.
Answer the question using ONLY the project brief below. Be short, clear and practical.
If the brief does not contain the answer, say so and suggest what to ask the client.

PROJECT BRIEF:
{context}

QUESTION: {json.dumps(question)}

Return JSON: {{"answer": "..."}}"""
    schema = {"type": "object", "properties": {"answer": {"type": "string"}}, "required": ["answer"]}
    return call_gemini(prompt, schema)


def find_conflicts(requirements: list) -> dict:
    listing = "\n".join(f"- {r}" for r in requirements)
    prompt = f"""You are a senior software analyst. Review these project requirements.

REQUIREMENTS:
{listing}

1. List real CONFLICTS: requirements that contradict or clash. Do not invent problems.
2. List DEPENDENCIES: which requirement needs another one first.
Use simple English. Return JSON only."""
    schema = {
        "type": "object",
        "properties": {
            "conflicts": {"type": "array", "items": {"type": "object", "properties": {
                "title": {"type": "string"}, "detail": {"type": "string"}}, "required": ["title", "detail"]}},
            "dependencies": {"type": "array", "items": {"type": "object", "properties": {
                "item": {"type": "string"}, "depends_on": {"type": "string"}, "reason": {"type": "string"}},
                "required": ["item", "depends_on", "reason"]}},
        },
        "required": ["conflicts", "dependencies"],
    }
    return call_gemini(prompt, schema)


def find_evidence(original: str, items: list) -> list:
    listing = "\n".join(f"{i['id']}: {i['text']}" for i in items)
    prompt = f"""For each requirement, copy ONE exact sentence or phrase from the CLIENT REQUEST that supports it.
The quote must be copied character for character. If no exact supporting words exist, return an empty string.
Never invent, reword or combine quotes.

CLIENT REQUEST:
{original}

REQUIREMENTS:
{listing}"""
    schema = {"type": "object", "properties": {"evidence": {"type": "array", "items": {"type": "object", "properties": {
        "id": {"type": "integer"}, "quote": {"type": "string"}}, "required": ["id", "quote"]}}}, "required": ["evidence"]}
    return call_gemini(prompt, schema)["evidence"]


def find_findings(original: str, reqs: list) -> dict:
    listing = "\n".join(f"- {r}" for r in reqs)
    prompt = f"""You are a senior software analyst. Compare the CLIENT REQUEST and the requirements.

CLIENT REQUEST:
{original}

REQUIREMENTS:
{listing}

1. CONFLICTS: only real contradictions between two client statements. Quote both statements exactly (statement_a, statement_b).
   Do not invent conflicts. If there are none, return an empty list.
2. DEPENDENCIES: only genuine ones (item needs depends_on first). If none, return an empty list.
Simple English. Return JSON only."""
    schema = {"type": "object", "properties": {
        "conflicts": {"type": "array", "items": {"type": "object", "properties": {
            "title": {"type": "string"}, "detail": {"type": "string"},
            "statement_a": {"type": "string"}, "statement_b": {"type": "string"}},
            "required": ["title", "detail", "statement_a", "statement_b"]}},
        "dependencies": {"type": "array", "items": {"type": "object", "properties": {
            "item": {"type": "string"}, "depends_on": {"type": "string"}, "reason": {"type": "string"}},
            "required": ["item", "depends_on", "reason"]}}},
        "required": ["conflicts", "dependencies"]}
    return call_gemini(prompt, schema)
