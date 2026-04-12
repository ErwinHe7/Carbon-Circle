from langgraph.graph import END, START, StateGraph

from app.states import FeedbackState


def aggregate_feedback(state: FeedbackState) -> FeedbackState:
    state.should_schedule_follow_up = state.follow_up_count >= 1 or state.support_count >= 3
    state.should_suppress_pattern = state.skeptical_count >= 2
    return state


def build_feedback_graph():
    graph = StateGraph(FeedbackState)
    graph.add_node("aggregate", aggregate_feedback)
    graph.add_edge(START, "aggregate")
    graph.add_edge("aggregate", END)
    return graph.compile()
