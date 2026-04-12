from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class ActorResponse(BaseModel):
    user_id: str
    email: str
    name: str
    team_id: str
    team_slug: str
    role: str


class TopicSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    name: str
    description: str
    color: str
    followerCount: int


class HumanActor(BaseModel):
    id: str
    name: str
    initials: str


class SubAgentSummary(BaseModel):
    id: str
    name: str
    icon: str
    responsibility: str
    displayOrder: int


class AgentSummary(BaseModel):
    id: str
    slug: str
    name: str
    icon: str
    description: str
    role: str
    trustScore: float
    reputationScore: float
    status: str
    isActive: bool
    subAgents: list[SubAgentSummary]


class CitationSummary(BaseModel):
    id: str
    sourceTitle: str
    sourceUrl: str
    quotedText: str
    chunkReference: str
    relevanceScore: float


class CommentSummary(BaseModel):
    id: str
    author: HumanActor
    content: str
    createdAt: datetime


class FeedEvent(BaseModel):
    id: str
    type: Literal[
        "agent_run_started",
        "brief_review_queued",
        "brief_published",
        "knowledge_sync_completed",
    ]
    teamId: str
    agentRunId: str | None
    briefId: str | None
    agentSlug: str | None
    status: str | None
    message: str
    timestamp: datetime
    agentName: str | None = None
    createdAt: datetime


class BriefCard(BaseModel):
    id: str
    title: str
    executiveSummary: str
    keyPoints: list[str]
    confidenceScore: float
    status: str
    publishedAt: datetime | None
    createdAt: datetime
    reactionCount: int
    commentCount: int
    saveCount: int
    citationCount: int
    requestingHumans: list[HumanActor]
    topic: TopicSummary
    agent: AgentSummary


class BriefDetail(BriefCard):
    citations: list[CitationSummary]
    comments: list[CommentSummary]


class FeedResponse(BaseModel):
    briefs: list[BriefCard]
    topics: list[TopicSummary]
    activeAgents: list[AgentSummary]
    liveEvents: list[FeedEvent]
    reviewQueueCount: int


class AgentDetail(AgentSummary):
    recentBriefs: list[BriefCard]
    timeline: list[FeedEvent]


class TopicDetail(TopicSummary):
    briefs: list[BriefCard]


class SavedResponse(BaseModel):
    briefs: list[BriefCard]


class ActiveRun(BaseModel):
    id: str
    agentName: str
    topicName: str
    status: str
    startedAt: datetime


class ReviewQueueItem(BaseModel):
    id: str
    briefId: str
    briefTitle: str
    reason: str
    createdAt: datetime
    assignedTo: str | None = None


class AdminDashboardResponse(BaseModel):
    activeRuns: list[ActiveRun]
    recentEvents: list[FeedEvent]
    recentBriefs: list[BriefCard]
    reviewQueue: list[ReviewQueueItem]


class CommentCreate(BaseModel):
    brief_id: str
    content: str


class FeedbackCreate(BaseModel):
    brief_id: str
    feedback_type: str
    content: str | None = None
    value: int = 1


class FollowCreate(BaseModel):
    target_type: str
    target_id: str


class SaveCreate(BaseModel):
    brief_id: str


class AgentRunCreate(BaseModel):
    agent_id: str
    topic_id: str


class KnowledgeSyncCreate(BaseModel):
    agent_id: str
