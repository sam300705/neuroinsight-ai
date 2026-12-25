import asyncio
import json

import pytest

from neuroinsight_api.research_assistant import (
    GroqResearchProvider,
    OpenAIResearchProvider,
    answer_research_question,
    configured_provider,
    GROQ_MAX_COMPLETION_TOKENS,
    extract_groq_response_text,
)
from neuroinsight_api.schemas import ChatRequest


def _explanation(answer: str = "This is a research explanation; qualified radiologist review is required.", **overrides) -> str:
    payload = {
        "answer": answer,
        "category": "general",
        "medical_advice_refused": False,
        "manual_review_reminder": True,
        "disclaimer_required": True,
    }
    payload.update(overrides)
    return json.dumps(payload)


def _groq_response(content: str, finish_reason: str = "stop") -> dict:
    return {
        "choices": [{"index": 0, "finish_reason": finish_reason, "message": {"role": "assistant", "content": content}}],
    }


REQUEST = ChatRequest(question="Explain the confidence score", predicted_class="glioma", model_confidence_score=0.7)


def test_groq_parser_extracts_single_assistant_message():
    assert extract_groq_response_text(_groq_response("hello")) == "hello"


@pytest.mark.parametrize(
    "raw",
    [
        {},
        {"choices": []},
        {"choices": [{"finish_reason": "length", "message": {"role": "assistant", "content": "x"}}]},
        {"choices": [{"finish_reason": "stop", "message": {"role": "user", "content": "x"}}]},
        {"choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": "   "}}]},
        {"choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": None}}]},
        {"choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": "a"}}, {"finish_reason": "stop", "message": {"role": "assistant", "content": "b"}}]},
    ],
)
def test_groq_parser_fails_closed_on_missing_or_ambiguous_output(raw):
    with pytest.raises(ValueError):
        extract_groq_response_text(raw)


def test_groq_adapter_uses_bearer_key_json_mode_and_no_scan_identifiers():
    captured = {}

    def post_json(url, headers, payload):
        captured.update(url=url, headers=headers, payload=payload)
        return _groq_response(_explanation())

    provider = GroqResearchProvider("test-key", "openai/gpt-oss-120b", post_json)
    result = provider.explain(REQUEST)

    assert result.manual_review_reminder is True
    assert captured["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert captured["headers"]["Authorization"] == "Bearer test-key"
    assert captured["payload"]["model"] == "openai/gpt-oss-120b"
    assert captured["payload"]["response_format"] == {"type": "json_object"}
    # Reasoning tokens and a Hindi JSON answer need more room than 400 tokens.
    assert captured["payload"]["max_completion_tokens"] == GROQ_MAX_COMPLETION_TOKENS
    assert GROQ_MAX_COMPLETION_TOKENS >= 1000
    prompt = captured["payload"]["messages"][0]["content"]
    assert "Required JSON schema" in prompt
    assert '"scan_id"' not in prompt and '"email"' not in prompt and '"storage_key"' not in prompt


def test_groq_adapter_rejects_non_contract_answer_and_falls_back_offline():
    bad = _groq_response(_explanation(manual_review_reminder=False))

    def post_json(url, headers, payload):
        return bad

    provider = GroqResearchProvider("test-key", "model", post_json)
    reply = asyncio.run(answer_research_question(REQUEST, provider))
    assert reply.source == "offline_faq"
    assert reply.attempted_provider == "groq"


def test_groq_unsafe_clinical_answer_falls_back_offline():
    def post_json(url, headers, payload):
        return _groq_response(_explanation("You have glioma based on this image."))

    reply = asyncio.run(answer_research_question(REQUEST, GroqResearchProvider("k", "m", post_json)))
    assert reply.source == "offline_faq"


def test_groq_success_is_reported_as_groq_source():
    def post_json(url, headers, payload):
        return _groq_response(_explanation("The confidence score describes the classifier decision only."))

    reply = asyncio.run(answer_research_question(REQUEST, GroqResearchProvider("k", "m", post_json)))
    assert reply.source == "groq"
    assert reply.attempted_provider == "groq"


def test_groq_is_enabled_only_with_key_and_model(monkeypatch):
    for key in ("AI_PROVIDER", "GROQ_API_KEY", "GROQ_MODEL", "OPENAI_API_KEY", "OPENAI_MODEL"):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("AI_PROVIDER", "groq")
    assert configured_provider() is None
    monkeypatch.setenv("GROQ_API_KEY", "key")
    assert configured_provider() is None
    monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
    assert isinstance(configured_provider(), GroqResearchProvider)
    assert not isinstance(configured_provider(), OpenAIResearchProvider)


def test_chat_response_schema_accepts_groq_source():
    from neuroinsight_api.schemas import ChatResponse

    fields = {
        "answer": "Research explanation.",
        "source": "groq",
        "category": "general",
        "medical_advice_refused": False,
        "manual_review_reminder": True,
        "disclaimer_required": True,
        "safety_notice": "Academic and research use only.",
    }
    assert ChatResponse.model_validate(fields).source == "groq"


def test_http_post_sends_explicit_user_agent_for_providers(monkeypatch):
    from neuroinsight_api import research_assistant

    captured = {}

    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return b"{}"

    def fake_urlopen(request, timeout):
        captured["user_agent"] = request.get_header("User-agent")
        return FakeResponse()

    monkeypatch.setattr(research_assistant, "urlopen", fake_urlopen)
    research_assistant._http_post_json("https://api.groq.com/openai/v1/chat/completions", {"Authorization": "Bearer k"}, {"a": 1})
    assert captured["user_agent"].startswith("NeuroInsight-AI")
