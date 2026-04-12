import asyncio
import json
from datetime import UTC, datetime

from redis.asyncio import from_url as redis_from_url

from app.config import get_settings
from app.graphs.brief_generation import build_brief_generation_graph
from app.graphs.ingestion import build_ingestion_graph
from app.states import BriefGenerationState, IngestionState
from app.storage import (
    complete_ingestion,
    mark_run_rejected,
    mark_run_running,
    persist_published_brief,
    persist_review_brief,
    publish_event,
)

settings = get_settings()


async def handle_brief_job(job: dict) -> None:
    graph = build_brief_generation_graph()
    state = BriefGenerationState(
        team_id=job["team_id"],
        agent_run_id=job["agent_run_id"],
        agent_id=job["agent_id"],
        topic_id=job["topic_id"],
        generation_mode="mock" if settings.llm_provider == "mock" else "real",
    )
    await mark_run_running(state.agent_run_id)
    await publish_event(
        {
            "id": state.agent_run_id,
            "type": "agent_run_started",
            "teamId": state.team_id,
            "agentRunId": state.agent_run_id,
            "briefId": None,
            "agentSlug": None,
            "status": "running",
            "message": "Agent run started.",
            "timestamp": datetime.now(UTC).isoformat(),
            "createdAt": datetime.now(UTC).isoformat(),
            "agentName": None,
        }
    )
    result = await graph.ainvoke(state)
    final_state = BriefGenerationState.model_validate(result)
    if final_state.outcome == "publish":
        brief_id = await persist_published_brief(final_state)
        await publish_event(
            {
                "id": brief_id,
                "type": "brief_published",
                "teamId": final_state.team_id,
                "agentRunId": final_state.agent_run_id,
                "briefId": brief_id,
                "agentSlug": final_state.agent_slug,
                "status": "published",
                "message": f"{final_state.agent_name} published a new brief.",
                "timestamp": datetime.now(UTC).isoformat(),
                "createdAt": datetime.now(UTC).isoformat(),
                "agentName": final_state.agent_name,
            }
        )
    elif final_state.outcome == "review":
        brief_id = await persist_review_brief(final_state)
        await publish_event(
            {
                "id": brief_id,
                "type": "brief_review_queued",
                "teamId": final_state.team_id,
                "agentRunId": final_state.agent_run_id,
                "briefId": brief_id,
                "agentSlug": final_state.agent_slug,
                "status": "review",
                "message": f"{final_state.agent_name} queued a brief for human review.",
                "timestamp": datetime.now(UTC).isoformat(),
                "createdAt": datetime.now(UTC).isoformat(),
                "agentName": final_state.agent_name,
            }
        )
    else:
        await mark_run_rejected(final_state)


async def handle_ingestion_job(job: dict) -> None:
    graph = build_ingestion_graph()
    state = IngestionState(
        team_id=job["team_id"],
        agent_run_id=job["agent_run_id"],
        agent_id=job["agent_id"],
    )
    await mark_run_running(state.agent_run_id)
    result = await graph.ainvoke(state)
    final_state = IngestionState.model_validate(result)
    await complete_ingestion(final_state)
    await publish_event(
        {
            "id": final_state.agent_run_id,
            "type": "knowledge_sync_completed",
            "teamId": final_state.team_id,
            "agentRunId": final_state.agent_run_id,
            "briefId": None,
            "agentSlug": None,
            "status": "completed",
            "message": "Knowledge sync completed.",
            "timestamp": datetime.now(UTC).isoformat(),
            "createdAt": datetime.now(UTC).isoformat(),
            "agentName": None,
        }
    )


async def consume_jobs() -> None:
    redis = redis_from_url(settings.redis_url, decode_responses=True)
    pubsub = redis.pubsub()
    await pubsub.subscribe("worker.jobs")
    try:
        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=3.0)
            if message and message.get("data"):
                job = json.loads(message["data"])
                if job["job_type"] == "brief_generation":
                    await handle_brief_job(job)
                elif job["job_type"] == "knowledge_sync":
                    await handle_ingestion_job(job)
            await asyncio.sleep(1)
    finally:
        await pubsub.unsubscribe("worker.jobs")
        await pubsub.aclose()
        await redis.aclose()


def main() -> None:
    asyncio.run(consume_jobs())
