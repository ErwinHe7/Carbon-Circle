import asyncio
import json
import uuid
from datetime import UTC, datetime

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from redis.asyncio import from_url as redis_from_url
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import get_settings
from app.db.session import get_db
from app.models import (
    AgentProfile,
    AgentRun,
    Brief,
    BriefStatus,
    Comment,
    Feedback,
    Follow,
    GenerationMode,
    HumanReviewQueue,
    Membership,
    MembershipRole,
    ReviewStatus,
    RunStatus,
    RunType,
    SavedBrief,
    Team,
    Topic,
    User,
)
from app.schemas import (
    ActiveRun,
    ActorResponse,
    AdminDashboardResponse,
    AgentDetail,
    AgentRunCreate,
    AgentSummary,
    BriefCard,
    BriefDetail,
    CitationSummary,
    CommentCreate,
    CommentSummary,
    FeedEvent,
    FeedResponse,
    FeedbackCreate,
    FollowCreate,
    HumanActor,
    KnowledgeSyncCreate,
    ReviewQueueItem,
    SaveCreate,
    SavedResponse,
    SubAgentSummary,
    TopicDetail,
    TopicSummary,
)
from app.security import Actor, decode_session_bridge, require_actor

settings = get_settings()
app = FastAPI(title=settings.app_name)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _make_initials(name: str) -> str:
    parts = [part[0] for part in name.split()[:2] if part]
    return "".join(parts).upper() or "AH"


def serialize_topic(topic: Topic) -> TopicSummary:
    return TopicSummary(
        id=str(topic.id),
        slug=topic.slug,
        name=topic.name,
        description=topic.description,
        color=topic.color,
        followerCount=topic.follower_count,
    )


def serialize_sub_agents(agent: AgentProfile) -> list[SubAgentSummary]:
    return [
        SubAgentSummary(
            id=str(sub_agent.id),
            name=sub_agent.name,
            icon=sub_agent.icon,
            responsibility=sub_agent.responsibility,
            displayOrder=sub_agent.display_order,
        )
        for sub_agent in agent.sub_agents
    ]


def serialize_agent(agent: AgentProfile) -> AgentSummary:
    return AgentSummary(
        id=str(agent.id),
        slug=agent.slug,
        name=agent.name,
        icon=agent.icon,
        description=agent.description,
        role=agent.role,
        trustScore=agent.trust_score,
        reputationScore=agent.reputation_score,
        status=agent.status.value,
        isActive=agent.is_active,
        subAgents=serialize_sub_agents(agent),
    )


def serialize_humans_from_brief(brief: Brief) -> list[HumanActor]:
    unique: dict[str, HumanActor] = {}
    for comment in brief.comments:
        unique[str(comment.user.id)] = HumanActor(
            id=str(comment.user.id),
            name=comment.user.name,
            initials=_make_initials(comment.user.name),
        )
    for feedback in brief.feedback_items:
        unique[str(feedback.user.id)] = HumanActor(
            id=str(feedback.user.id),
            name=feedback.user.name,
            initials=_make_initials(feedback.user.name),
        )
    return list(unique.values())[:3]


def serialize_brief_card(brief: Brief) -> BriefCard:
    reaction_count = len([item for item in brief.feedback_items if item.feedback_type != "follow_up"])
    return BriefCard(
        id=str(brief.id),
        title=brief.title,
        executiveSummary=brief.executive_summary,
        keyPoints=list(brief.key_points),
        confidenceScore=brief.confidence_score,
        status=brief.status.value,
        publishedAt=brief.published_at,
        createdAt=brief.created_at,
        reactionCount=reaction_count,
        commentCount=len(brief.comments),
        saveCount=len(brief.saved_by),
        citationCount=len(brief.citations),
        requestingHumans=serialize_humans_from_brief(brief),
        topic=serialize_topic(brief.topic),
        agent=serialize_agent(brief.agent),
    )


def serialize_brief_detail(brief: Brief) -> BriefDetail:
    return BriefDetail(
        **serialize_brief_card(brief).model_dump(),
        citations=[
            CitationSummary(
                id=str(citation.id),
                sourceTitle=citation.source_title,
                sourceUrl=citation.source_url,
                quotedText=citation.quoted_text,
                chunkReference=citation.chunk_reference,
                relevanceScore=citation.relevance_score,
            )
            for citation in brief.citations
        ],
        comments=[
            CommentSummary(
                id=str(comment.id),
                author=HumanActor(
                    id=str(comment.user.id),
                    name=comment.user.name,
                    initials=_make_initials(comment.user.name),
                ),
                content=comment.content,
                createdAt=comment.created_at,
            )
            for comment in brief.comments
        ],
    )


def feed_score(brief: Brief) -> float:
    age_hours = max(
        (datetime.now(UTC) - (brief.published_at or brief.created_at)).total_seconds() / 3600,
        1,
    )
    recency_weight = max(0.0, 1 - min(age_hours / 120, 1))
    engagement_weight = min(
        1.0,
        (len(brief.feedback_items) + len(brief.comments) * 1.4 + len(brief.saved_by) * 1.2) / 12,
    )
    agent_trust_weight = brief.agent.trust_score * 0.35 + brief.agent.reputation_score * 0.15
    low_confidence_penalty = max(0.0, 0.72 - brief.confidence_score) * 0.6
    return recency_weight * 0.3 + engagement_weight * 0.2 + agent_trust_weight - low_confidence_penalty


def build_event_payload(run: AgentRun) -> FeedEvent:
    if run.run_type == RunType.knowledge_sync and run.status == RunStatus.completed:
        event_type = "knowledge_sync_completed"
        message = run.summary or f"{run.agent.name} refreshed its approved source pack."
    elif run.status == RunStatus.review:
        event_type = "brief_review_queued"
        message = run.summary or f"{run.agent.name} sent a brief to human review."
    elif run.status in {RunStatus.published, RunStatus.completed}:
        event_type = "brief_published"
        message = run.summary or f"{run.agent.name} published a new briefing."
    else:
        event_type = "agent_run_started"
        message = run.summary or f"{run.agent.name} started a new agent run."

    first_brief_id = str(run.briefs[0].id) if run.briefs else None
    timestamp = run.completed_at or run.started_at
    return FeedEvent(
        id=str(run.id),
        type=event_type,
        teamId=str(run.team_id),
        agentRunId=str(run.id),
        briefId=first_brief_id,
        agentSlug=run.agent.slug,
        status=run.status.value,
        message=message,
        timestamp=timestamp,
        createdAt=timestamp,
        agentName=run.agent.name,
    )


async def get_topics_for_team(session: AsyncSession, team_id: str) -> list[Topic]:
    result = await session.scalars(
        select(Topic).where(Topic.team_id == uuid.UUID(team_id)).order_by(Topic.name)
    )
    return list(result)


async def get_active_agents_for_team(session: AsyncSession, team_id: str) -> list[AgentProfile]:
    result = await session.scalars(
        select(AgentProfile)
        .options(selectinload(AgentProfile.sub_agents))
        .where(AgentProfile.team_id == uuid.UUID(team_id), AgentProfile.is_active.is_(True))
        .order_by(AgentProfile.name)
    )
    return list(result)


async def get_recent_runs(
    session: AsyncSession,
    team_id: str,
    limit: int = 6,
    agent_slug: str | None = None,
) -> list[AgentRun]:
    stmt = (
        select(AgentRun)
        .options(selectinload(AgentRun.agent), selectinload(AgentRun.briefs))
        .join(AgentProfile)
        .where(AgentRun.team_id == uuid.UUID(team_id))
        .order_by(AgentRun.started_at.desc())
        .limit(limit)
    )
    if agent_slug:
        stmt = stmt.where(AgentProfile.slug == agent_slug)
    result = await session.scalars(stmt)
    return list(result)


async def get_published_briefs_for_team(session: AsyncSession, team_id: str) -> list[Brief]:
    result = await session.scalars(
        select(Brief)
        .options(
            selectinload(Brief.topic),
            selectinload(Brief.agent).selectinload(AgentProfile.sub_agents),
            selectinload(Brief.comments).selectinload(Comment.user),
            selectinload(Brief.feedback_items).selectinload(Feedback.user),
            selectinload(Brief.saved_by),
            selectinload(Brief.citations),
        )
        .where(Brief.team_id == uuid.UUID(team_id), Brief.status == BriefStatus.published)
    )
    briefs = list(result)
    briefs.sort(key=feed_score, reverse=True)
    return briefs


async def get_actor_user(session: AsyncSession, actor: Actor) -> User:
    user = await session.scalar(select(User).where(User.email == actor.email))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unknown actor")
    return user


async def publish_job(job: dict) -> None:
    redis = redis_from_url(settings.redis_url, decode_responses=True)
    await redis.publish("worker.jobs", json.dumps(job))
    await redis.aclose()


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/auth/sync", response_model=ActorResponse)
async def auth_sync(
    session: AsyncSession = Depends(get_db),
    x_internal_session: str | None = Header(default=None),
) -> ActorResponse:
    if not x_internal_session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing session bridge")

    payload = decode_session_bridge(x_internal_session)
    email = payload["email"]
    name = payload.get("name") or email
    team_slug = payload.get("team_slug") or settings.default_team_slug
    role_value = payload.get("role") or MembershipRole.analyst.value

    user = await session.scalar(select(User).where(User.email == email))
    if not user:
        user = User(email=email, name=name)
        session.add(user)

    team = await session.scalar(select(Team).where(Team.slug == team_slug))
    if not team:
        team = Team(slug=team_slug, name="Northstar Advisory")
        session.add(team)
        await session.flush()

    await session.flush()

    membership = await session.scalar(
        select(Membership).where(Membership.user_id == user.id, Membership.team_id == team.id)
    )
    if not membership:
        membership = Membership(
            user_id=user.id,
            team_id=team.id,
            role=MembershipRole(role_value),
        )
        session.add(membership)

    await session.commit()
    return ActorResponse(
        user_id=str(user.id),
        email=user.email,
        name=user.name,
        team_id=str(team.id),
        team_slug=team.slug,
        role=membership.role.value,
    )


@app.get("/feed", response_model=FeedResponse)
async def feed(
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> FeedResponse:
    briefs, topics, agents, runs = await asyncio.gather(
        get_published_briefs_for_team(session, actor.team_id),
        get_topics_for_team(session, actor.team_id),
        get_active_agents_for_team(session, actor.team_id),
        get_recent_runs(session, actor.team_id),
    )
    review_queue_count = await session.scalar(
        select(func.count()).select_from(HumanReviewQueue).where(
            HumanReviewQueue.team_id == uuid.UUID(actor.team_id),
            HumanReviewQueue.status == ReviewStatus.open,
        )
    )
    return FeedResponse(
        briefs=[serialize_brief_card(brief) for brief in briefs],
        topics=[serialize_topic(topic) for topic in topics],
        activeAgents=[serialize_agent(agent) for agent in agents],
        liveEvents=[build_event_payload(run) for run in runs],
        reviewQueueCount=review_queue_count or 0,
    )


@app.get("/briefs/{brief_id}", response_model=BriefDetail)
async def brief_detail(
    brief_id: str,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> BriefDetail:
    brief = await session.scalar(
        select(Brief)
        .options(
            selectinload(Brief.topic),
            selectinload(Brief.agent).selectinload(AgentProfile.sub_agents),
            selectinload(Brief.comments).selectinload(Comment.user),
            selectinload(Brief.feedback_items).selectinload(Feedback.user),
            selectinload(Brief.saved_by),
            selectinload(Brief.citations),
        )
        .where(Brief.id == uuid.UUID(brief_id), Brief.team_id == uuid.UUID(actor.team_id))
    )
    if not brief:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brief not found")
    return serialize_brief_detail(brief)


@app.get("/agents/{slug}", response_model=AgentDetail)
async def agent_detail(
    slug: str,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> AgentDetail:
    agent = await session.scalar(
        select(AgentProfile)
        .options(selectinload(AgentProfile.sub_agents))
        .where(AgentProfile.slug == slug, AgentProfile.team_id == uuid.UUID(actor.team_id))
    )
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    recent_briefs = await session.scalars(
        select(Brief)
        .options(
            selectinload(Brief.topic),
            selectinload(Brief.agent).selectinload(AgentProfile.sub_agents),
            selectinload(Brief.comments).selectinload(Comment.user),
            selectinload(Brief.feedback_items).selectinload(Feedback.user),
            selectinload(Brief.saved_by),
            selectinload(Brief.citations),
        )
        .where(Brief.agent_id == agent.id, Brief.status == BriefStatus.published)
        .order_by(Brief.published_at.desc())
        .limit(5)
    )

    timeline = await get_recent_runs(session, actor.team_id, agent_slug=slug)
    return AgentDetail(
        **serialize_agent(agent).model_dump(),
        recentBriefs=[serialize_brief_card(brief) for brief in list(recent_briefs)],
        timeline=[build_event_payload(run) for run in timeline],
    )


@app.get("/topics/{slug}", response_model=TopicDetail)
async def topic_detail(
    slug: str,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> TopicDetail:
    topic = await session.scalar(
        select(Topic).where(Topic.slug == slug, Topic.team_id == uuid.UUID(actor.team_id))
    )
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")

    briefs = await session.scalars(
        select(Brief)
        .options(
            selectinload(Brief.topic),
            selectinload(Brief.agent).selectinload(AgentProfile.sub_agents),
            selectinload(Brief.comments).selectinload(Comment.user),
            selectinload(Brief.feedback_items).selectinload(Feedback.user),
            selectinload(Brief.saved_by),
            selectinload(Brief.citations),
        )
        .where(Brief.topic_id == topic.id, Brief.status == BriefStatus.published)
        .order_by(Brief.published_at.desc())
    )

    return TopicDetail(
        **serialize_topic(topic).model_dump(),
        briefs=[serialize_brief_card(brief) for brief in list(briefs)],
    )


@app.get("/saved", response_model=SavedResponse)
async def saved_briefs(
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> SavedResponse:
    user = await get_actor_user(session, actor)
    briefs = await session.scalars(
        select(Brief)
        .join(SavedBrief)
        .options(
            selectinload(Brief.topic),
            selectinload(Brief.agent).selectinload(AgentProfile.sub_agents),
            selectinload(Brief.comments).selectinload(Comment.user),
            selectinload(Brief.feedback_items).selectinload(Feedback.user),
            selectinload(Brief.saved_by),
            selectinload(Brief.citations),
        )
        .where(SavedBrief.user_id == user.id)
        .order_by(Brief.published_at.desc())
    )
    return SavedResponse(briefs=[serialize_brief_card(brief) for brief in list(briefs)])


@app.post("/comments")
async def create_comment(
    payload: CommentCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user = await get_actor_user(session, actor)
    comment = Comment(
        brief_id=uuid.UUID(payload.brief_id),
        user_id=user.id,
        content=payload.content,
    )
    session.add(comment)
    await session.commit()
    return {"status": "ok"}


@app.post("/feedback")
async def create_feedback(
    payload: FeedbackCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user = await get_actor_user(session, actor)
    feedback = Feedback(
        brief_id=uuid.UUID(payload.brief_id),
        user_id=user.id,
        feedback_type=payload.feedback_type,
        value=payload.value,
        content=payload.content,
    )
    session.add(feedback)
    await session.commit()
    return {"status": "ok"}


@app.post("/follow")
async def create_follow(
    payload: FollowCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user = await get_actor_user(session, actor)
    follow = Follow(
        user_id=user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
    )
    session.add(follow)
    await session.commit()
    return {"status": "ok"}


@app.post("/save")
async def create_saved_brief(
    payload: SaveCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user = await get_actor_user(session, actor)
    exists = await session.scalar(
        select(SavedBrief).where(
            SavedBrief.user_id == user.id,
            SavedBrief.brief_id == uuid.UUID(payload.brief_id),
        )
    )
    if not exists:
        session.add(SavedBrief(user_id=user.id, brief_id=uuid.UUID(payload.brief_id)))
        await session.commit()
    return {"status": "ok"}


@app.get("/admin/review-queue", response_model=list[ReviewQueueItem])
async def admin_review_queue(
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> list[ReviewQueueItem]:
    review_items = await session.scalars(
        select(HumanReviewQueue)
        .options(
            selectinload(HumanReviewQueue.brief),
            selectinload(HumanReviewQueue.assigned_to),
        )
        .where(
            HumanReviewQueue.team_id == uuid.UUID(actor.team_id),
            HumanReviewQueue.status == ReviewStatus.open,
        )
        .order_by(HumanReviewQueue.created_at.desc())
    )
    return [
        ReviewQueueItem(
            id=str(item.id),
            briefId=str(item.brief_id),
            briefTitle=item.brief.title if item.brief else "Queued brief",
            reason=item.reason,
            createdAt=item.created_at,
            assignedTo=item.assigned_to.name if item.assigned_to else None,
        )
        for item in review_items
    ]


@app.get("/admin/dashboard", response_model=AdminDashboardResponse)
async def admin_dashboard(
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> AdminDashboardResponse:
    review_queue = await admin_review_queue(actor, session)
    runs = await session.scalars(
        select(AgentRun)
        .options(
            selectinload(AgentRun.agent),
            selectinload(AgentRun.topic),
            selectinload(AgentRun.briefs),
        )
        .where(AgentRun.team_id == uuid.UUID(actor.team_id))
        .order_by(AgentRun.started_at.desc())
        .limit(12)
    )
    recent_runs = list(runs)
    recent_briefs = await get_published_briefs_for_team(session, actor.team_id)
    active_runs = [
        ActiveRun(
            id=str(run.id),
            agentName=run.agent.name,
            topicName=run.topic.name if run.topic else "Knowledge sync",
            status=run.status.value,
            startedAt=run.started_at,
        )
        for run in recent_runs
        if run.status in {RunStatus.queued, RunStatus.running, RunStatus.review}
    ]
    return AdminDashboardResponse(
        activeRuns=active_runs,
        recentEvents=[build_event_payload(run) for run in recent_runs[:8]],
        recentBriefs=[serialize_brief_card(brief) for brief in recent_briefs[:4]],
        reviewQueue=review_queue,
    )


@app.post("/admin/agents/run")
async def trigger_agent_run(
    payload: AgentRunCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    run = AgentRun(
        team_id=uuid.UUID(actor.team_id),
        agent_id=uuid.UUID(payload.agent_id),
        topic_id=uuid.UUID(payload.topic_id),
        run_type=RunType.brief_generation,
        status=RunStatus.queued,
        generation_mode=GenerationMode.mock,
        summary="Queued by operator from the admin console.",
    )
    session.add(run)
    await session.commit()
    await publish_job(
        {
            "job_type": "brief_generation",
            "agent_run_id": str(run.id),
            "team_id": actor.team_id,
            "agent_id": payload.agent_id,
            "topic_id": payload.topic_id,
        }
    )
    return {"status": "queued", "agent_run_id": str(run.id)}


@app.post("/admin/knowledge/sync")
async def trigger_knowledge_sync(
    payload: KnowledgeSyncCreate,
    actor: Actor = Depends(require_actor),
    session: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    run = AgentRun(
        team_id=uuid.UUID(actor.team_id),
        agent_id=uuid.UUID(payload.agent_id),
        topic_id=None,
        run_type=RunType.knowledge_sync,
        status=RunStatus.queued,
        generation_mode=GenerationMode.mock,
        summary="Queued approved-source sync from the admin console.",
    )
    session.add(run)
    await session.commit()
    await publish_job(
        {
            "job_type": "knowledge_sync",
            "agent_run_id": str(run.id),
            "team_id": actor.team_id,
            "agent_id": payload.agent_id,
        }
    )
    return {"status": "queued", "agent_run_id": str(run.id)}


@app.get("/events/feed")
async def feed_events() -> StreamingResponse:
    async def event_generator():
        redis = redis_from_url(settings.redis_url, decode_responses=True)
        pubsub = redis.pubsub()
        await pubsub.subscribe("feed_events")
        try:
            while True:
                message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=5.0)
                if message and message.get("data"):
                    yield f"data: {message['data']}\n\n"
                else:
                    heartbeat = {
                        "id": "heartbeat",
                        "type": "agent_run_started",
                        "teamId": "",
                        "agentRunId": None,
                        "briefId": None,
                        "agentSlug": None,
                        "status": "idle",
                        "message": "heartbeat",
                        "timestamp": datetime.now(UTC).isoformat(),
                        "createdAt": datetime.now(UTC).isoformat(),
                        "agentName": None,
                    }
                    yield f"data: {json.dumps(heartbeat)}\n\n"
                await asyncio.sleep(1)
        finally:
            await pubsub.unsubscribe("feed_events")
            await pubsub.aclose()
            await redis.aclose()

    return StreamingResponse(event_generator(), media_type="text/event-stream")
