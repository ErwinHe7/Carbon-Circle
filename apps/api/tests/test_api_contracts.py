from datetime import UTC, datetime
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.main import app, build_event_payload, feed_score
from app.models import RunStatus, RunType


def test_health_route() -> None:
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_build_event_payload_for_knowledge_sync() -> None:
    run = SimpleNamespace(
        id="run-1",
        team_id="team-1",
        run_type=RunType.knowledge_sync,
        status=RunStatus.completed,
        summary="Sync complete",
        agent=SimpleNamespace(name="Beacon", slug="beacon"),
        briefs=[],
        started_at=datetime.now(UTC),
        completed_at=datetime.now(UTC),
    )
    payload = build_event_payload(run)
    assert payload.type == "knowledge_sync_completed"
    assert payload.agentName == "Beacon"


def test_feed_score_rewards_confidence_and_engagement() -> None:
    now = datetime.now(UTC)
    strong = SimpleNamespace(
        published_at=now,
        created_at=now,
        feedback_items=[1, 2, 3],
        comments=[1, 2],
        saved_by=[1],
        confidence_score=0.9,
        agent=SimpleNamespace(trust_score=0.9, reputation_score=0.85),
    )
    weak = SimpleNamespace(
        published_at=now,
        created_at=now,
        feedback_items=[],
        comments=[],
        saved_by=[],
        confidence_score=0.5,
        agent=SimpleNamespace(trust_score=0.6, reputation_score=0.55),
    )
    assert feed_score(strong) > feed_score(weak)
