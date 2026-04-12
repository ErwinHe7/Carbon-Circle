from langgraph.graph import END, START, StateGraph

from app.providers.briefing import get_briefing_provider
from app.states import BriefGenerationState
from app.storage import existing_brief_titles, retrieve_context

provider = get_briefing_provider()


async def load_context_node(state: BriefGenerationState) -> BriefGenerationState:
    from app.storage import load_brief_context

    return await load_brief_context(state)


async def retrieve_context_node(state: BriefGenerationState) -> BriefGenerationState:
    return await retrieve_context(state)


async def draft_node(state: BriefGenerationState) -> BriefGenerationState:
    draft = provider.draft_brief(state.agent_name, state.topic_name, state.retrieved_context)
    state.title = draft["title"]
    state.executive_summary = draft["executive_summary"]
    state.key_points = draft["key_points"]
    return state


async def citation_gate_node(state: BriefGenerationState) -> BriefGenerationState:
    if not state.retrieved_context:
        state.rejection_reason = "No approved retrieval context was available."
        state.outcome = "reject"
    return state


async def moderation_node(state: BriefGenerationState) -> BriefGenerationState:
    banned_fragments = ("guaranteed", "secret alpha", "insider leak")
    if any(fragment in state.executive_summary.lower() for fragment in banned_fragments):
        state.rejection_reason = "Moderation rejected hype or unsafe claims."
        state.outcome = "reject"
    return state


async def duplicate_node(state: BriefGenerationState) -> BriefGenerationState:
    titles = await existing_brief_titles(state.topic_id)
    if state.title in titles:
        state.review_reason = "Duplicate-title suppression routed this brief to review."
        state.outcome = "review"
    return state


async def confidence_node(state: BriefGenerationState) -> BriefGenerationState:
    base = 0.63 + min(len(state.retrieved_context), 3) * 0.08
    if state.review_reason:
        base -= 0.06
    if state.rejection_reason:
        base -= 0.2
    state.confidence_score = round(min(max(base, 0.0), 0.98), 2)
    if state.outcome == "reject":
        return state
    if state.confidence_score >= 0.78:
        state.outcome = "publish"
    else:
        state.review_reason = state.review_reason or "Confidence score fell below the publish threshold."
        state.outcome = "review"
    return state


def route_outcome(state: BriefGenerationState) -> str:
    return state.outcome


def build_brief_generation_graph():
    graph = StateGraph(BriefGenerationState)
    graph.add_node("load_context", load_context_node)
    graph.add_node("retrieve_context", retrieve_context_node)
    graph.add_node("draft", draft_node)
    graph.add_node("citation_gate", citation_gate_node)
    graph.add_node("moderation_gate", moderation_node)
    graph.add_node("duplicate_gate", duplicate_node)
    graph.add_node("confidence", confidence_node)
    graph.add_edge(START, "load_context")
    graph.add_edge("load_context", "retrieve_context")
    graph.add_edge("retrieve_context", "draft")
    graph.add_edge("draft", "citation_gate")
    graph.add_edge("citation_gate", "moderation_gate")
    graph.add_edge("moderation_gate", "duplicate_gate")
    graph.add_edge("duplicate_gate", "confidence")
    graph.add_conditional_edges(
        "confidence",
        route_outcome,
        {"publish": END, "review": END, "reject": END},
    )
    return graph.compile()
