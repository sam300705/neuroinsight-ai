import pytest
from pydantic import ValidationError

from neuroinsight_api.knowledge_base import (
    MAX_REFERENCE_SECTIONS,
    SECTION_IDS,
    SECTIONS,
    reference_block,
    retrieve_sections,
    section_text,
)
from neuroinsight_api.research_assistant import _provider_prompt, _unsafe_provider_answer
from neuroinsight_api.schemas import ChatRequest


def test_section_ids_are_unique_stable_and_fully_bilingual():
    assert len(set(SECTION_IDS)) == len(SECTION_IDS) == len(SECTIONS)
    for section in SECTIONS:
        assert section.section_id.count(".") == 1, section.section_id
        assert section.en.strip() and section.hi.strip()
        assert len(section.en) <= 300 and len(section.hi) <= 300
        assert section.keywords_en, section.section_id


@pytest.mark.parametrize("section", SECTIONS, ids=lambda s: s.section_id)
def test_reference_text_passes_the_same_safety_check_as_provider_answers(section):
    # Approved text is fed back to the model; it must never itself read as diagnosis, prescription or prognosis.
    assert not _unsafe_provider_answer(section.en)
    assert not _unsafe_provider_answer(section.hi)


def test_scope_section_is_always_first_and_selection_is_bounded():
    sections = retrieve_sections("Why is the heatmap shown and what is the confidence score?")
    assert sections[0].section_id == "scope.research_only"
    assert len(sections) <= MAX_REFERENCE_SECTIONS
    assert len({s.section_id for s in sections}) == len(sections)


def test_retrieval_is_deterministic():
    question = "How is the outline area measured?"
    assert [s.section_id for s in retrieve_sections(question)] == [s.section_id for s in retrieve_sections(question)]


@pytest.mark.parametrize(
    ("question", "expected"),
    [
        ("What does confidence mean?", "score.classifier_confidence"),
        ("Is the Grad-CAM heatmap a tumor boundary?", "gradcam.qualitative_only"),
        ("Why was this flagged for review?", "review.low_confidence_or_conflict"),
        ("What does possible tumor (type unclear) mean?", "finding.possible_tumor_type_unclear"),
        ("कॉन्फिडेंस का क्या मतलब है?", "score.classifier_confidence"),
    ],
)
def test_topical_questions_retrieve_the_matching_section(question, expected):
    assert expected in [s.section_id for s in retrieve_sections(question)]


def test_unrelated_question_gets_only_the_scope_section():
    assert [s.section_id for s in retrieve_sections("hello there")] == ["scope.research_only"]


def test_limit_must_be_positive():
    with pytest.raises(ValueError):
        retrieve_sections("confidence", limit=0)


def test_reference_block_uses_requested_language_and_only_fixed_section_text():
    sections = retrieve_sections("confidence", limit=2)
    english = reference_block(sections, "en")
    hindi = reference_block(sections, "hi")
    assert english.splitlines()[0].startswith("[scope.research_only] ")
    assert section_text(sections[1], "en") in english
    assert section_text(sections[1], "hi") in hindi
    assert section_text(sections[1], "en") not in hindi


def test_provider_prompt_carries_approved_sections_and_one_user_question():
    request = ChatRequest(question="What does confidence mean?", language="hi", predicted_class="glioma", model_confidence_score=0.7)
    prompt = _provider_prompt(request)
    assert "Approved reference sections" in prompt
    assert "[score.classifier_confidence]" in prompt
    assert section_text(next(s for s in SECTIONS if s.section_id == "score.classifier_confidence"), "hi") in prompt
    assert prompt.count("User question:") == 1
    assert prompt.count("What does confidence mean?") == 1


def test_chat_request_cannot_carry_image_bytes_into_the_prompt():
    # The schema forbids extra fields, so pixel or base64 payloads cannot reach any provider prompt.
    with pytest.raises(ValidationError):
        ChatRequest(question="What is this?", grad_cam_png_base64="iVBORw0KGgo=")
    with pytest.raises(ValidationError):
        ChatRequest(question="What is this?", image_base64="iVBORw0KGgo=")
