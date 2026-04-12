import json
import uuid
from datetime import UTC, datetime

from redis.asyncio import from_url as redis_from_url
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import get_settings
from app.states import BriefGenerationState, IngestionState, RetrievedContext

settings = get_settings()
engine = create_async_engine(settings.database_url, future=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def publish_event(payload: dict) -> None:
    redis = redis_from_url(settings.redis_url, decode_responses=True)
    await redis.publish("feed_events", json.dumps(payload))
    await redis.aclose()


async def mark_run_running(agent_run_id: str) -> None:
    async with SessionLocal() as session:
        await session.execute(
            text(
                """
                UPDATE agent_runs
                SET status = 'running'
                WHERE id = CAST(:agent_run_id AS uuid)
                """
            ),
            {"agent_run_id": agent_run_id},
        )
        await session.commit()


async def load_brief_context(state: BriefGenerationState) -> BriefGenerationState:
    async with SessionLocal() as session:
        agent_row = (
            await session.execute(
                text(
                    """
                    SELECT id, name, slug
                    FROM agent_profiles
                    WHERE id = CAST(:agent_id AS uuid)
                    """
                ),
                {"agent_id": state.agent_id},
            )
        ).mappings().one()
        topic_row = (
            await session.execute(
                text(
                    """
                    SELECT id, name
                    FROM topics
                    WHERE id = CAST(:topic_id AS uuid)
                    """
                ),
                {"topic_id": state.topic_id},
            )
        ).mappings().one()
        sub_agents = (
            await session.execute(
                text(
                    """
                    SELECT name, icon, responsibility
                    FROM sub_agent_profiles
                    WHERE parent_agent_id = CAST(:agent_id AS uuid)
                    ORDER BY display_order
                    """
                ),
                {"agent_id": state.agent_id},
            )
        ).mappings().all()

    state.agent_name = agent_row["name"]
    state.agent_slug = agent_row["slug"]
    state.topic_name = topic_row["name"]
    state.sub_agents = [dict(row) for row in sub_agents]
    return state


async def retrieve_context(state: BriefGenerationState) -> BriefGenerationState:
    async with SessionLocal() as session:
        rows = (
            await session.execute(
                text(
                    """
                    SELECT kd.id AS knowledge_document_id,
                           kd.title AS source_title,
                           kd.source_url AS source_url,
                           kc.chunk_reference AS chunk_reference,
                           kc.content AS quoted_text,
                           kd.freshness_score AS relevance_score
                    FROM knowledge_documents kd
                    JOIN knowledge_chunks kc ON kc.knowledge_document_id = kd.id
                    WHERE kd.team_id = CAST(:team_id AS uuid)
                      AND kd.is_approved = true
                      AND (kd.agent_id = CAST(:agent_id AS uuid) OR kd.agent_id IS NULL)
                    ORDER BY kd.freshness_score DESC
                    LIMIT 3
                    """
                ),
                {"team_id": state.team_id, "agent_id": state.agent_id},
            )
        ).mappings().all()
    state.retrieved_context = [RetrievedContext(**row) for row in rows]
    return state


async def existing_brief_titles(topic_id: str) -> list[str]:
    async with SessionLocal() as session:
        rows = (
            await session.execute(
                text(
                    """
                    SELECT title
                    FROM briefs
                    WHERE topic_id = :topic_id::uuid
                    """
                ),
                {"topic_id": topic_id},
            )
        ).scalars().all()
    return list(rows)


async def persist_published_brief(state: BriefGenerationState) -> str:
    brief_id = str(uuid.uuid4())
    now = datetime.now(UTC)
    async with SessionLocal() as session:
        await session.execute(
            text(
                """
                INSERT INTO briefs (
                    id, team_id, topic_id, agent_id, agent_run_id, title,
                    executive_summary, key_points, confidence_score, status,
                    generation_mode, published_at, created_at, updated_at
                ) VALUES (
                    CAST(:id AS uuid), CAST(:team_id AS uuid), CAST(:topic_id AS uuid), CAST(:agent_id AS uuid), CAST(:agent_run_id AS uuid), :title,
                    CAST(:executive_summary AS text), CAST(:key_points AS json), :confidence_score, 'published',
                    :generation_mode, :published_at, :created_at, :updated_at
                )
                """
            ),
            {
                "id": brief_id,
                "team_id": state.team_id,
                "topic_id": state.topic_id,
                "agent_id": state.agent_id,
                "agent_run_id": state.agent_run_id,
                "title": state.title,
                "executive_summary": state.executive_summary,
                "key_points": json.dumps(state.key_points),
                "confidence_score": state.confidence_score,
                "generation_mode": state.generation_mode,
                "published_at": now,
                "created_at": now,
                "updated_at": now,
            },
        )
        for context in state.retrieved_context:
            await session.execute(
                text(
                    """
                    INSERT INTO citations (
                        id, brief_id, knowledge_document_id, source_title, source_url,
                        quoted_text, chunk_reference, relevance_score, source_pack,
                        source_published_at, retrieved_at
                    )
                    SELECT CAST(:id AS uuid), CAST(:brief_id AS uuid), CAST(:knowledge_document_id AS uuid), :source_title, :source_url,
                           :quoted_text, :chunk_reference, :relevance_score, kd.source_pack,
                           kd.source_published_at, :retrieved_at
                    FROM knowledge_documents kd
                    WHERE kd.id = CAST(:knowledge_document_id AS uuid)
                    """
                ),
                {
                    "id": str(uuid.uuid4()),
                    "brief_id": brief_id,
                    "knowledge_document_id": context.knowledge_document_id,
                    "source_title": context.source_title,
                    "source_url": context.source_url,
                    "quoted_text": context.quoted_text,
                    "chunk_reference": context.chunk_reference,
                    "relevance_score": context.relevance_score,
                    "retrieved_at": now,
                },
            )
        await session.execute(
            text(
                """
                UPDATE agent_runs
                SET status = 'published', completed_at = :completed_at
                WHERE id = CAST(:agent_run_id AS uuid)
                """
            ),
            {"completed_at": now, "agent_run_id": state.agent_run_id},
        )
        await session.execute(
            text(
                """
                UPDATE agent_profiles
                SET status = 'published'
                WHERE id = CAST(:agent_id AS uuid)
                """
            ),
            {"agent_id": state.agent_id},
        )
        await session.commit()
    return brief_id


async def persist_review_brief(state: BriefGenerationState) -> str:
    brief_id = str(uuid.uuid4())
    now = datetime.now(UTC)
    async with SessionLocal() as session:
        await session.execute(
            text(
                """
                INSERT INTO briefs (
                    id, team_id, topic_id, agent_id, agent_run_id, title,
                    executive_summary, key_points, confidence_score, status,
                    generation_mode, review_reason, created_at, updated_at
                ) VALUES (
                    CAST(:id AS uuid), CAST(:team_id AS uuid), CAST(:topic_id AS uuid), CAST(:agent_id AS uuid), CAST(:agent_run_id AS uuid), :title,
                    CAST(:executive_summary AS text), CAST(:key_points AS json), :confidence_score, 'review',
                    :generation_mode, :review_reason, :created_at, :updated_at
                )
                """
            ),
            {
                "id": brief_id,
                "team_id": state.team_id,
                "topic_id": state.topic_id,
                "agent_id": state.agent_id,
                "agent_run_id": state.agent_run_id,
                "title": state.title,
                "executive_summary": state.executive_summary,
                "key_points": json.dumps(state.key_points),
                "confidence_score": state.confidence_score,
                "generation_mode": state.generation_mode,
                "review_reason": state.review_reason or "Low confidence requires a human check.",
                "created_at": now,
                "updated_at": now,
            },
        )
        await session.execute(
            text(
                """
                INSERT INTO human_review_queue (
                    id, team_id, brief_id, agent_run_id, reason, status, created_at
                ) VALUES (
                    CAST(:id AS uuid), CAST(:team_id AS uuid), CAST(:brief_id AS uuid), CAST(:agent_run_id AS uuid), :reason, 'open', :created_at
                )
                """
            ),
            {
                "id": str(uuid.uuid4()),
                "team_id": state.team_id,
                "brief_id": brief_id,
                "agent_run_id": state.agent_run_id,
                "reason": state.review_reason or "Low confidence requires a human check.",
                "created_at": now,
            },
        )
        await session.execute(
            text(
                """
                UPDATE agent_runs
                SET status = 'review', completed_at = :completed_at
                WHERE id = CAST(:agent_run_id AS uuid)
                """
            ),
            {"completed_at": now, "agent_run_id": state.agent_run_id},
        )
        await session.execute(
            text(
                """
                UPDATE agent_profiles
                SET status = 'review'
                WHERE id = CAST(:agent_id AS uuid)
                """
            ),
            {"agent_id": state.agent_id},
        )
        await session.commit()
    return brief_id


async def mark_run_rejected(state: BriefGenerationState) -> None:
    async with SessionLocal() as session:
        await session.execute(
            text(
                """
                UPDATE agent_runs
                SET status = 'failed', completed_at = :completed_at, summary = :summary
                WHERE id = CAST(:agent_run_id AS uuid)
                """
            ),
            {
                "completed_at": datetime.now(UTC),
                "summary": state.rejection_reason or "Worker rejected the brief.",
                "agent_run_id": state.agent_run_id,
            },
        )
        await session.commit()


async def complete_ingestion(state: IngestionState) -> None:
    now = datetime.now(UTC)
    async with SessionLocal() as session:
        await session.execute(
            text(
                """
                UPDATE agent_runs
                SET status = 'completed', completed_at = :completed_at, summary = :summary
                WHERE id = CAST(:agent_run_id AS uuid)
                """
            ),
            {
                "completed_at": now,
                "summary": "Approved source sync completed with refreshed freshness metadata.",
                "agent_run_id": state.agent_run_id,
            },
        )
        await session.commit()
