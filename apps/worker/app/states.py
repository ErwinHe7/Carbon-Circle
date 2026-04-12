from typing import Literal

from pydantic import BaseModel, Field


class RetrievedContext(BaseModel):
    knowledge_document_id: str
    source_title: str
    source_url: str
    chunk_reference: str
    quoted_text: str
    relevance_score: float


class BriefGenerationState(BaseModel):
    team_id: str
    agent_run_id: str
    agent_id: str
    topic_id: str
    generation_mode: Literal["mock", "real"] = "mock"
    agent_name: str = ""
    agent_slug: str = ""
    topic_name: str = ""
    sub_agents: list[dict[str, str]] = Field(default_factory=list)
    retrieved_context: list[RetrievedContext] = Field(default_factory=list)
    title: str = ""
    executive_summary: str = ""
    key_points: list[str] = Field(default_factory=list)
    confidence_score: float = 0.0
    review_reason: str | None = None
    rejection_reason: str | None = None
    outcome: Literal["pending", "publish", "review", "reject"] = "pending"


class FeedbackState(BaseModel):
    team_id: str
    agent_id: str
    brief_id: str
    support_count: int = 0
    skeptical_count: int = 0
    follow_up_count: int = 0
    should_schedule_follow_up: bool = False
    should_suppress_pattern: bool = False


class IngestionState(BaseModel):
    team_id: str
    agent_run_id: str
    agent_id: str
    source_pack: str = "approved-pack"
    documents_indexed: int = 0
    freshness_score: float = 0.0
    outcome: Literal["completed", "failed"] = "completed"
