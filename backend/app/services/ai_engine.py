"""Dual-mode AI Interview Engine.

Supports:
1. Optional Gemini API (when GEMINI_API_KEY is configured in .env)
2. Optional OpenAI API (when OPENAI_API_KEY is configured in .env)
3. Built-in Smart Local Rubric AI Engine (zero-config, works offline & deterministically)
"""

from __future__ import annotations

import json
import re
from typing import Any

import httpx

from app.config import get_settings

settings = get_settings()

FILLER_WORDS = [
    "um", "uh", "like", "you know", "basically", "actually", "literally", "sort of", "kind of", "i mean"
]

STAR_PATTERNS = {
    "situation": [
        r"\bsituation\b", r"\bcontext\b", r"\bat my (last|previous|current)\b",
        r"\bwhen i worked\b", r"\bwe were\b", r"\bon a project\b", r"\bfaced a\b",
        r"\bduring\b", r"\bour team\b",
    ],
    "task": [
        r"\btask\b", r"\bresponsibility\b", r"\bgoal was\b", r"\bobjective\b",
        r"\bneeded to\b", r"\basked to\b", r"\bmy role\b", r"\bchallenge was\b",
        r"\bhad to\b",
    ],
    "action": [
        r"\bi implemented\b", r"\bi built\b", r"\bi designed\b", r"\bi refactored\b",
        r"\bi led\b", r"\bi created\b", r"\bi analyzed\b", r"\bi collaborated\b",
        r"\bi optimized\b", r"\bi migrated\b", r"\bi resolved\b", r"\bi decided\b",
        r"\bi worked\b", r"\bwe implemented\b", r"\bapproach\b", r"\bfirst\b", r"\bthen\b",
    ],
    "result": [
        r"\bresult\b", r"\boutcome\b", r"\bimpact\b", r"\breduced\b", r"\bincreased\b",
        r"\bimproved\b", r"\bsaved\b", r"\bfaster\b", r"\bpercent\b", r"%",
        r"\bsuccessfully\b", r"\bdelivered\b", r"\bmeasured\b", r"\blearned\b",
    ],
}

STRUCTURE_MARKERS = [
    "first", "second", "third", "finally", "additionally", "for example",
    "for instance", "because", "therefore", "trade-off", "tradeoff",
    "however", "in contrast", "specifically", "step",
]

COMPLEXITY_MARKERS = [
    "o(n", "o(1", "o(log", "time complexity", "space complexity", "latency",
    "throughput", "scalab", "index", "cache", "async", "transaction",
    "acid", "idempoten", "bottleneck", "benchmark", "profile", "edge case",
]


def _clamp(val: float, low: float = 0.0, high: float = 100.0) -> float:
    return round(max(low, min(high, val)), 1)


def _count_fillers(text: str) -> int:
    lower = text.lower()
    count = 0
    for phrase in FILLER_WORDS:
        count += len(re.findall(r"\b" + re.escape(phrase) + r"\b", lower))
    return count


def _analyze_star(text: str) -> dict[str, Any]:
    lower = text.lower()
    detected: dict[str, bool] = {}
    for key, patterns in STAR_PATTERNS.items():
        detected[key] = any(re.search(p, lower) for p in patterns)
    present_count = sum(1 for v in detected.values() if v)
    detected["completeness"] = int((present_count / 4) * 100)
    return detected


def evaluate_answer_local(
    question_text: str,
    category: str,
    expected_keywords: list[str],
    user_answer: str,
    code_snippet: str = "",
    is_skipped: bool = False,
) -> dict[str, Any]:
    """Deterministic multi-dimensional rubric evaluator."""
    if is_skipped or (not user_answer.strip() and not code_snippet.strip()):
        return {
            "score": 0.0,
            "technical_score": 0.0,
            "clarity_score": 0.0,
            "depth_score": 0.0,
            "relevance_score": 0.0,
            "ai_feedback": "Question was skipped. Try outlining your thought process out loud — even a structured partial answer scores higher than skipping in real interviews.",
            "strengths": [],
            "missing_points": [f"Cover key concept: {kw}" for kw in expected_keywords[:4]] or ["Provide a structured answer with concrete examples."],
            "matched_keywords": [],
            "star_analysis": _analyze_star("") if category.lower() == "behavioral" else None,
            "filler_word_count": 0,
        }

    combined = f"{user_answer} {code_snippet}".strip()
    lower = combined.lower()
    words = re.findall(r"\b\w+\b", user_answer)
    word_count = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", user_answer) if s.strip()]
    sentence_count = max(1, len(sentences))
    fillers = _count_fillers(user_answer)

    # 1. Keyword / Relevance matching
    matched_keywords: list[str] = []
    missing_keywords: list[str] = []
    for kw in expected_keywords:
        kw_lower = kw.lower().strip()
        if not kw_lower:
            continue
        # Match full phrase or all significant tokens
        if kw_lower in lower:
            matched_keywords.append(kw)
        else:
            tokens = [t for t in re.split(r"[\s\-_/]+", kw_lower) if len(t) > 2]
            if tokens and all(t in lower for t in tokens):
                matched_keywords.append(kw)
            else:
                missing_keywords.append(kw)

    if expected_keywords:
        kw_ratio = len(matched_keywords) / len(expected_keywords)
    else:
        kw_ratio = 0.65 if word_count >= 40 else 0.35

    relevance_score = _clamp(28 + kw_ratio * 67 + (5 if word_count >= 50 else 0))

    # 2. Depth & completeness
    if word_count >= 130:
        length_pts = 56
    elif word_count >= 80:
        length_pts = 48
    elif word_count >= 45:
        length_pts = 38
    elif word_count >= 20:
        length_pts = 24
    else:
        length_pts = 10

    example_bonus = 10 if re.search(r"(for example|for instance|e\.g\.|in my project|at work|such as)", lower) else 0
    metric_bonus = 8 if re.search(r"(\d+%|\d+ms|\d+x|\d+ seconds|\d+ users|\d+ req)", lower) else 0
    complexity_bonus = min(14, sum(4 for m in COMPLEXITY_MARKERS if m in lower))
    code_bonus = 10 if len(code_snippet.strip()) > 25 else 0
    depth_score = _clamp(length_pts + example_bonus + metric_bonus + complexity_bonus + code_bonus)

    # 3. Clarity & Structure
    marker_hits = sum(1 for m in STRUCTURE_MARKERS if m in lower)
    structure_pts = min(22, marker_hits * 6)
    avg_words_per_sentence = word_count / sentence_count
    pacing_pts = 18 if 10 <= avg_words_per_sentence <= 28 else (12 if 6 <= avg_words_per_sentence <= 36 else 6)
    filler_penalty = min(18, fillers * 3.5)
    paragraph_bonus = 6 if "\n" in user_answer or sentence_count >= 3 else 0
    clarity_score = _clamp(50 + structure_pts + pacing_pts + paragraph_bonus - filler_penalty)

    # 4. Technical / STAR Accuracy
    star_analysis = None
    if category.lower() == "behavioral":
        star_analysis = _analyze_star(user_answer)
        star_pct = star_analysis["completeness"]
        technical_score = _clamp(star_pct * 0.68 + kw_ratio * 24 + metric_bonus)
    else:
        technical_score = _clamp(22 + kw_ratio * 58 + complexity_bonus + (8 if code_snippet.strip() else 0))

    # Weighted overall score
    if category.lower() == "behavioral":
        overall = (
            technical_score * 0.30
            + clarity_score * 0.30
            + depth_score * 0.25
            + relevance_score * 0.15
        )
    else:
        overall = (
            technical_score * 0.40
            + relevance_score * 0.25
            + depth_score * 0.20
            + clarity_score * 0.15
        )
    overall = _clamp(overall)

    # Generate actionable strengths & gaps
    strengths: list[str] = []
    if matched_keywords:
        preview = ", ".join(matched_keywords[:4])
        strengths.append(f"Accurately addressed core concepts: {preview}.")
    if word_count >= 75:
        strengths.append(f"Strong level of detail ({word_count} words) with clear elaboration.")
    if marker_hits >= 2:
        strengths.append("Well-structured explanation using clear transitions and sequencing.")
    if metric_bonus > 0:
        strengths.append("Quantified impact with concrete numbers or performance metrics.")
    if example_bonus > 0:
        strengths.append("Grounded the explanation with practical examples.")
    if code_snippet.strip():
        strengths.append("Included code/pseudocode to reinforce the technical explanation.")
    if star_analysis and star_analysis["completeness"] >= 75:
        strengths.append("Followed the STAR framework effectively for a behavioral answer.")
    if fillers == 0 and word_count >= 30:
        strengths.append("Clean, confident phrasing with zero detected filler words.")
    if not strengths:
        strengths.append("Attempted the question directly — build on this with concrete details and keywords.")

    missing_points: list[str] = []
    for kw in missing_keywords[:4]:
        missing_points.append(f"Mention and explain '{kw}' to strengthen technical coverage.")
    if word_count < 45:
        missing_points.append("Expand your answer to 60–150 words so the interviewer hears both the 'what' and the 'why'.")
    if star_analysis:
        for part in ("situation", "task", "action", "result"):
            if not star_analysis[part]:
                missing_points.append(f"Add a clearer STAR '{part.title()}' segment.")
    elif category.lower() in {"technical", "system design"} and complexity_bonus == 0:
        missing_points.append("Discuss trade-offs, scalability, edge cases, or time/space complexity.")
    if metric_bonus == 0:
        missing_points.append("Include a measurable outcome (e.g., latency reduced by 40%, error rate drop, throughput gain).")
    if fillers >= 3:
        missing_points.append(f"Reduce filler words ({fillers} detected, e.g., 'um', 'like', 'basically') for crisper delivery.")

    # Narrative critique
    if overall >= 85:
        tone = "Excellent, interview-ready response!"
    elif overall >= 70:
        tone = "Solid answer with strong fundamentals and a few opportunities to sharpen."
    elif overall >= 50:
        tone = "Decent foundation, though key depth or concepts are missing."
    else:
        tone = "Needs more structure and technical specificity to stand out."

    summary_parts = [tone]
    if expected_keywords:
        summary_parts.append(
            f"You covered {len(matched_keywords)} of {len(expected_keywords)} target concepts."
        )
    if star_analysis:
        missing_star = [p.title() for p in ("situation", "task", "action", "result") if not star_analysis[p]]
        if not missing_star:
            summary_parts.append("All four STAR components are present.")
        else:
            summary_parts.append(f"Consider adding the missing STAR elements: {', '.join(missing_star)}.")
    if missing_keywords:
        summary_parts.append(f"Key concepts worth weaving in next time: {', '.join(missing_keywords[:3])}.")

    return {
        "score": overall,
        "technical_score": technical_score,
        "clarity_score": clarity_score,
        "depth_score": depth_score,
        "relevance_score": relevance_score,
        "ai_feedback": " ".join(summary_parts),
        "strengths": strengths[:5],
        "missing_points": missing_points[:5],
        "matched_keywords": matched_keywords,
        "star_analysis": star_analysis,
        "filler_word_count": fillers,
    }


def _extract_json_block(raw: str) -> dict[str, Any] | None:
    raw = raw.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", raw)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                return None
    return None


async def _evaluate_with_gemini(prompt: str) -> dict[str, Any] | None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
    params = {"key": settings.GEMINI_API_KEY}
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, params=params, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return _extract_json_block(text)
    except Exception:
        return None


async def _evaluate_with_openai(prompt: str) -> dict[str, Any] | None:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}
    payload = {
        "model": settings.OPENAI_MODEL,
        "temperature": 0.3,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You are an expert technical hiring manager grading mock interviews. Respond strictly with valid JSON."},
            {"role": "user", "content": prompt},
        ],
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            return _extract_json_block(text)
    except Exception:
        return None


async def evaluate_answer(
    question_text: str,
    category: str,
    difficulty: str,
    expected_keywords: list[str],
    user_answer: str,
    code_snippet: str = "",
    is_skipped: bool = False,
) -> tuple[dict[str, Any], str]:
    """Evaluate a candidate's answer using external LLM if configured, else local rubric engine."""
    if is_skipped or (not user_answer.strip() and not code_snippet.strip()):
        return evaluate_answer_local(
            question_text, category, expected_keywords, user_answer, code_snippet, is_skipped=True
        ), "local-rubric-ai"

    provider = settings.active_ai_provider
    if provider in {"gemini", "openai"}:
        prompt = f"""
Evaluate this {difficulty} {category} interview answer strictly as JSON with keys:
- score (number 0-100)
- technical_score (number 0-100)
- clarity_score (number 0-100)
- depth_score (number 0-100)
- relevance_score (number 0-100)
- ai_feedback (string, 2-4 concise sentences of actionable coaching)
- strengths (list of 2-4 short strings)
- missing_points (list of 2-4 short strings)
- matched_keywords (list of matched expected concepts)

Question: {question_text}
Expected concepts: {expected_keywords}
Candidate Answer: {user_answer}
Code / Notes: {code_snippet or "None"}
"""
        llm_result = (
            await _evaluate_with_gemini(prompt)
            if provider == "gemini"
            else await _evaluate_with_openai(prompt)
        )
        if llm_result and isinstance(llm_result.get("score"), (int, float)):
            fillers = _count_fillers(user_answer)
            star = _analyze_star(user_answer) if category.lower() == "behavioral" else None
            return {
                "score": _clamp(float(llm_result.get("score", 70))),
                "technical_score": _clamp(float(llm_result.get("technical_score", llm_result.get("score", 70)))),
                "clarity_score": _clamp(float(llm_result.get("clarity_score", llm_result.get("score", 70)))),
                "depth_score": _clamp(float(llm_result.get("depth_score", llm_result.get("score", 70)))),
                "relevance_score": _clamp(float(llm_result.get("relevance_score", llm_result.get("score", 70)))),
                "ai_feedback": str(llm_result.get("ai_feedback", "")),
                "strengths": [str(x) for x in llm_result.get("strengths", [])][:5],
                "missing_points": [str(x) for x in llm_result.get("missing_points", [])][:5],
                "matched_keywords": [str(x) for x in llm_result.get("matched_keywords", [])][:10],
                "star_analysis": star,
                "filler_word_count": fillers,
            }, provider

    return evaluate_answer_local(
        question_text, category, expected_keywords, user_answer, code_snippet, is_skipped=False
    ), "local-rubric-ai"


def compute_readiness_verdict(overall_score: float) -> str:
    if overall_score >= 85:
        return "Strong Hire"
    if overall_score >= 72:
        return "Hire"
    if overall_score >= 58:
        return "Leaning Hire"
    return "Needs Practice"


def build_session_summary(
    role: str,
    overall_score: float,
    verdict: str,
    category_scores: dict[str, list[float]],
    all_strengths: list[str],
    all_missing: list[str],
) -> tuple[str, list[str], list[str]]:
    strengths_unique = list(dict.fromkeys(all_strengths))[:4]
    missing_unique = list(dict.fromkeys(all_missing))[:4]

    if category_scores:
        best_cat = max(category_scores.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))[0]
        weak_cat = min(category_scores.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))[0]
        cat_line = f"Strongest category: {best_cat}. Focus area to sharpen next: {weak_cat}."
    else:
        cat_line = ""

    summary = (
        f"You completed your {role} mock interview with an overall score of {overall_score:.1f}/100 "
        f"({verdict}). {cat_line} Review the question-by-question model answers below to lock in key concepts before the real interview."
    )
    return summary, strengths_unique, missing_unique
