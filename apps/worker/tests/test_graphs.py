import pytest

from app.graphs.brief_generation import confidence_node, moderation_node
from app.graphs.feedback import aggregate_feedback
from app.states import BriefGenerationState, FeedbackState, RetrievedContext


@pytest.mark.asyncio
async def test_confidence_node_publishes_high_confidence_state() -> None:
    state = BriefGenerationState(
        team_id="team",
        agent_run_id="run",
        agent_id="agent",
        topic_id="topic",
        retrieved_context=[
            RetrievedContext(
                knowledge_document_id="doc",
                source_title="Doc",
                source_url="https://example.com",
                chunk_reference="doc#1",
                quoted_text="Strong approved context.",
                relevance_score=0.9,
            ),
            RetrievedContext(
                knowledge_document_id="doc-2",
                source_title="Doc 2",
                source_url="https://example.com/2",
                chunk_reference="doc#2",
                quoted_text="Second approved context.",
                relevance_score=0.88,
            ),
            RetrievedContext(
                knowledge_document_id="doc-3",
                source_title="Doc 3",
                source_url="https://example.com/3",
                chunk_reference="doc#3",
                quoted_text="Third approved context.",
                relevance_score=0.86,
            ),
        ],
    )
    updated = await confidence_node(state)
    assert updated.outcome == "publish"
    assert updated.confidence_score >= 0.78


@pytest.mark.asyncio
async def test_moderation_node_rejects_hype_language() -> None:
    state = BriefGenerationState(
        team_id="team",
        agent_run_id="run",
        agent_id="agent",
        topic_id="topic",
        executive_summary="This is a guaranteed insider leak with secret alpha.",
    )
    updated = await moderation_node(state)
    assert updated.outcome == "reject"
    assert updated.rejection_reason is not None


def test_feedback_graph_flags_follow_up_and_suppression() -> None:
    state = FeedbackState(
        team_id="team",
        agent_id="agent",
        brief_id="brief",
        support_count=3,
        skeptical_count=2,
        follow_up_count=1,
    )
    updated = aggregate_feedback(state)
    assert updated.should_schedule_follow_up is True
    assert updated.should_suppress_pattern is True
