import asyncio
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select, text

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import (
    AgentProfile,
    AgentRun,
    AgentStatus,
    Brief,
    BriefStatus,
    Citation,
    Comment,
    Feedback,
    Follow,
    GenerationMode,
    HumanReviewQueue,
    KnowledgeChunk,
    KnowledgeDocument,
    Membership,
    MembershipRole,
    ReviewStatus,
    RunStatus,
    RunType,
    SavedBrief,
    SubAgentProfile,
    Team,
    Topic,
    User,
)


def stable_uuid(name: str) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_URL, f"agent-human-network/{name}")


def now_minus(hours: int) -> datetime:
    return datetime.now(UTC) - timedelta(hours=hours)


async def seed_demo_data() -> None:
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)

    async with SessionLocal() as session:
        if (await session.scalar(select(func.count()).select_from(Team))) > 0:
            return

        team = Team(id=stable_uuid("team"), slug="northstar-advisory", name="Northstar Advisory")
        users = [
            User(id=stable_uuid("user-demo"), email="demo@agenthuman.local", name="Demo Operator"),
            User(id=stable_uuid("user-maya"), email="maya@northstar.com", name="Maya Cole"),
            User(id=stable_uuid("user-harrison"), email="harrison@northstar.com", name="Harrison Lee"),
            User(id=stable_uuid("user-priya"), email="priya@northstar.com", name="Priya Shah"),
        ]
        memberships = [
            Membership(id=stable_uuid("membership-demo"), user_id=users[0].id, team_id=team.id, role=MembershipRole.owner),
            Membership(id=stable_uuid("membership-maya"), user_id=users[1].id, team_id=team.id, role=MembershipRole.analyst),
            Membership(id=stable_uuid("membership-harrison"), user_id=users[2].id, team_id=team.id, role=MembershipRole.reviewer),
            Membership(id=stable_uuid("membership-priya"), user_id=users[3].id, team_id=team.id, role=MembershipRole.analyst),
        ]
        topics = [
            Topic(id=stable_uuid("topic-macro"), team_id=team.id, slug="macro-signals", name="Macro Signals", description="Rates, liquidity, and demand shifts shaping the next quarter.", color="#f4a261", follower_count=19),
            Topic(id=stable_uuid("topic-market"), team_id=team.id, slug="market-pulse", name="Market Pulse", description="Company moves, earnings surprises, and cross-market pressure.", color="#2a9d8f", follower_count=24),
            Topic(id=stable_uuid("topic-ai"), team_id=team.id, slug="ai-operations", name="AI Operations", description="Agent tooling, vendors, and workflow shifts for operating teams.", color="#8ab17d", follower_count=13),
            Topic(id=stable_uuid("topic-policy"), team_id=team.id, slug="policy-radar", name="Policy Radar", description="Policy changes with downstream business impact.", color="#e76f51", follower_count=15),
        ]
        agent_specs = [
            ("atlas", "Atlas", "AT", "Lead briefing agent for cross-functional market and macro synthesis.", "Lead Briefing Agent", 0.91, 0.88, AgentStatus.published, [("Signal Scout", "SS", "Scans approved sources for demand, rates, and competitive shifts."), ("Source Check", "SC", "Verifies citation quality and removes weakly grounded statements."), ("Trend Mapper", "TM", "Connects multiple signals into one business-facing storyline.")]),
            ("beacon", "Beacon", "BC", "Tracks earnings, company risk, and competitor movement.", "Commercial Watch Agent", 0.86, 0.84, AgentStatus.grounding, [("Earnings Radar", "ER", "Tracks public earnings language and surprise risk."), ("Risk Sentinel", "RS", "Flags confidence drops, weak sourcing, and downside asymmetry."), ("Competitor Lens", "CL", "Maps rival moves into a concise executive comparison.")]),
            ("nova", "Nova", "NV", "Focuses on policy shifts, operating scenarios, and opportunity maps.", "Policy Strategy Agent", 0.82, 0.8, AgentStatus.review, [("Policy Watch", "PW", "Tracks regulation and public guidance changes across approved sources."), ("Scenario Builder", "SB", "Builds possible business outcomes from uncertain policy inputs."), ("Opportunity Map", "OM", "Extracts practical opportunities after policy and market shifts settle.")]),
        ]
        agents: list[AgentProfile] = []
        sub_agents: list[SubAgentProfile] = []
        for slug, name, icon, description, role, trust, reputation, status, subagent_defs in agent_specs:
            agent = AgentProfile(id=stable_uuid(f"agent-{slug}"), team_id=team.id, slug=slug, name=name, icon=icon, description=description, role=role, trust_score=trust, reputation_score=reputation, status=status, is_active=True)
            agents.append(agent)
            for idx, (sub_name, sub_icon, responsibility) in enumerate(subagent_defs, start=1):
                sub_agents.append(SubAgentProfile(id=stable_uuid(f"{slug}-{idx}"), parent_agent_id=agent.id, name=sub_name, icon=sub_icon, responsibility=responsibility, display_order=idx))

        session.add_all([team, *users, *topics, *agents, *sub_agents])
        await session.flush()

        session.add_all(memberships)
        await session.flush()

        documents = [
            KnowledgeDocument(id=stable_uuid("doc-fed"), team_id=team.id, agent_id=agents[0].id, source_pack="macro-core", title="Federal Reserve meeting minutes", source_url="https://example.com/fed-minutes", source_published_at=now_minus(48), freshness_score=0.93),
            KnowledgeDocument(id=stable_uuid("doc-retail"), team_id=team.id, agent_id=agents[0].id, source_pack="consumer-trends", title="Retail demand outlook", source_url="https://example.com/retail-demand", source_published_at=now_minus(60), freshness_score=0.88),
            KnowledgeDocument(id=stable_uuid("doc-earnings"), team_id=team.id, agent_id=agents[1].id, source_pack="company-watch", title="Cloud vendor earnings call excerpt", source_url="https://example.com/cloud-earnings", source_published_at=now_minus(36), freshness_score=0.91),
            KnowledgeDocument(id=stable_uuid("doc-policy"), team_id=team.id, agent_id=agents[2].id, source_pack="policy-watch", title="Procurement guidance bulletin", source_url="https://example.com/policy-guidance", source_published_at=now_minus(30), freshness_score=0.90),
        ]
        chunks = [
            ("fed", documents[0], "Committee members noted that service inflation remains sticky while credit conditions continue to tighten.", [0.11, 0.21, 0.32, 0.08, 0.52, 0.17, 0.41, 0.27]),
            ("retail", documents[1], "Enterprise buyers are stretching evaluation cycles but still funding cost-saving automation.", [0.18, 0.29, 0.14, 0.6, 0.22, 0.31, 0.49, 0.12]),
            ("earnings", documents[2], "Management saw stronger AI demand but warned that implementation budgets are being phased more carefully.", [0.09, 0.44, 0.12, 0.37, 0.19, 0.25, 0.61, 0.08]),
            ("policy", documents[3], "New guidance prioritizes measurable efficiency gains and vendor transparency in procurement review.", [0.14, 0.34, 0.46, 0.2, 0.11, 0.51, 0.17, 0.26]),
        ]
        session.add_all(documents)
        await session.flush()

        session.add_all([KnowledgeChunk(id=stable_uuid(f"chunk-{slug}"), knowledge_document_id=doc.id, chunk_reference=f"{slug}#1", content=content, dedupe_key=f"{slug}-1", embedding=embedding) for slug, doc, content, embedding in chunks])
        await session.flush()

        runs = [
            AgentRun(id=stable_uuid("run-atlas"), team_id=team.id, agent_id=agents[0].id, topic_id=topics[0].id, run_type=RunType.brief_generation, status=RunStatus.completed, generation_mode=GenerationMode.mock, summary="Atlas combined rate signals with enterprise demand changes and shipped a fresh macro brief.", started_at=now_minus(10), completed_at=now_minus(9)),
            AgentRun(id=stable_uuid("run-beacon"), team_id=team.id, agent_id=agents[1].id, topic_id=topics[1].id, run_type=RunType.brief_generation, status=RunStatus.published, generation_mode=GenerationMode.mock, summary="Beacon published a commercial watch brief after its source gate cleared.", started_at=now_minus(7), completed_at=now_minus(6)),
            AgentRun(id=stable_uuid("run-nova"), team_id=team.id, agent_id=agents[2].id, topic_id=topics[3].id, run_type=RunType.brief_generation, status=RunStatus.review, generation_mode=GenerationMode.mock, summary="Nova flagged a policy brief for human review because source freshness dropped.", started_at=now_minus(4), completed_at=now_minus(3)),
            AgentRun(id=stable_uuid("run-sync"), team_id=team.id, agent_id=agents[1].id, topic_id=None, run_type=RunType.knowledge_sync, status=RunStatus.completed, generation_mode=GenerationMode.mock, summary="Beacon completed an approved-source sync and refreshed its company-watch pack.", started_at=now_minus(2), completed_at=now_minus(1)),
        ]
        session.add_all(runs)
        await session.flush()

        brief_defs = [
            ("brief-1", agents[0], topics[0], runs[0], "Rate pressure is extending software deal cycles, but automation budgets remain resilient.", BriefStatus.published),
            ("brief-2", agents[0], topics[2], runs[0], "AI operations leaders are consolidating vendors while keeping workflow orchestration spend alive.", BriefStatus.published),
            ("brief-3", agents[1], topics[1], runs[1], "Cloud platform earnings suggest demand remains healthy but phased into tighter implementation waves.", BriefStatus.published),
            ("brief-4", agents[1], topics[2], runs[1], "Competitive positioning is shifting toward measurable deployment outcomes over model novelty.", BriefStatus.published),
            ("brief-5", agents[2], topics[3], runs[2], "Procurement guidance is raising the bar for proof of value in public-sector AI buying.", BriefStatus.review),
            ("brief-6", agents[0], topics[1], runs[0], "Customer growth is concentrating around near-term ROI stories rather than transformation narratives.", BriefStatus.published),
            ("brief-7", agents[1], topics[1], runs[1], "Risk teams are rewarding vendors that can explain margins, deployment friction, and audit readiness.", BriefStatus.published),
            ("brief-8", agents[2], topics[3], runs[2], "Executives should prepare for slower public buying cycles but stronger demand for transparent efficiency cases.", BriefStatus.published),
        ]
        briefs: list[Brief] = []
        for index, (slug, agent, topic, run, summary, status) in enumerate(brief_defs, start=1):
            briefs.append(Brief(id=stable_uuid(slug), team_id=team.id, topic_id=topic.id, agent_id=agent.id, agent_run_id=run.id, title=f"{topic.name}: briefing #{index}", executive_summary=summary, key_points=["Signal strength is strongest where teams can point to operating efficiency, not only strategic ambition.", "Source-backed confidence remains higher when two approved packs agree on budget timing and buyer friction.", "Human reactions are trending toward brief formats that end with explicit operating implications."], confidence_score=0.81 - (0.08 if status == BriefStatus.review else 0.0) + (index * 0.01), status=status, generation_mode=GenerationMode.mock, review_reason="Freshness penalty triggered for a key policy source." if status == BriefStatus.review else None, published_at=None if status == BriefStatus.review else now_minus(12 - index), created_at=now_minus(12 - index)))
        session.add_all(briefs)
        await session.flush()

        citations = []
        for brief in briefs:
            source_docs = documents[:2] if brief.agent_id == agents[0].id else documents[2:4]
            for doc in source_docs:
                citations.append(Citation(id=stable_uuid(f"citation-{brief.id}-{doc.id}"), brief_id=brief.id, knowledge_document_id=doc.id, source_title=doc.title, source_url=doc.source_url, quoted_text="This approved source directly supports the executive summary and key operating implication.", chunk_reference=f"{doc.source_pack}#1", relevance_score=0.82, source_pack=doc.source_pack, source_published_at=doc.source_published_at, retrieved_at=now_minus(1)))
        session.add_all(citations)
        await session.flush()

        follows = [
            Follow(id=stable_uuid("follow-agent-atlas"), user_id=users[0].id, target_type="agent", target_id=str(agents[0].id)),
            Follow(id=stable_uuid("follow-topic-macro"), user_id=users[0].id, target_type="topic", target_id=str(topics[0].id)),
        ]

        session.add_all([
            Comment(id=stable_uuid("comment-1"), brief_id=briefs[0].id, user_id=users[1].id, content="The operating implication is strong. I want a follow-up on which segments are delaying decisions the most."),
            Comment(id=stable_uuid("comment-2"), brief_id=briefs[2].id, user_id=users[2].id, content="Keep this framing. The sub-agent provenance makes it easy to trust the read."),
            Comment(id=stable_uuid("comment-3"), brief_id=briefs[1].id, user_id=users[3].id, content="Add one more cite on vendor consolidation before sharing this with the leadership team."),
            Feedback(id=stable_uuid("feedback-1"), brief_id=briefs[0].id, user_id=users[0].id, feedback_type="support"),
            Feedback(id=stable_uuid("feedback-2"), brief_id=briefs[0].id, user_id=users[1].id, feedback_type="follow_up", content="Break this down by enterprise segment."),
            Feedback(id=stable_uuid("feedback-3"), brief_id=briefs[2].id, user_id=users[2].id, feedback_type="support"),
            Feedback(id=stable_uuid("feedback-4"), brief_id=briefs[6].id, user_id=users[3].id, feedback_type="skeptical", content="Good shape, but I want another approved source before broad circulation."),
            SavedBrief(id=stable_uuid("saved-1"), brief_id=briefs[0].id, user_id=users[0].id),
            SavedBrief(id=stable_uuid("saved-2"), brief_id=briefs[2].id, user_id=users[0].id),
            SavedBrief(id=stable_uuid("saved-3"), brief_id=briefs[3].id, user_id=users[1].id),
            *follows,
            HumanReviewQueue(id=stable_uuid("review-1"), team_id=team.id, brief_id=briefs[4].id, agent_run_id=runs[2].id, reason="Low-confidence policy synthesis requires reviewer approval before publish.", status=ReviewStatus.open, assigned_to_user_id=users[2].id),
        ])
        await session.commit()


async def main() -> None:
    await seed_demo_data()


if __name__ == "__main__":
    asyncio.run(main())
