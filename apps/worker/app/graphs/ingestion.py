from langgraph.graph import END, START, StateGraph

from app.states import IngestionState


def run_ingestion(state: IngestionState) -> IngestionState:
    state.documents_indexed = 4
    state.freshness_score = 0.91
    state.outcome = "completed"
    return state


def build_ingestion_graph():
    graph = StateGraph(IngestionState)
    graph.add_node("ingest", run_ingestion)
    graph.add_edge(START, "ingest")
    graph.add_edge("ingest", END)
    return graph.compile()
