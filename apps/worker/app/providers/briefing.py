from app.states import RetrievedContext


class MockBriefingProvider:
    def draft_brief(
        self,
        agent_name: str,
        topic_name: str,
        context: list[RetrievedContext],
    ) -> dict:
        context_line = context[0].quoted_text if context else "Approved sources were limited."
        return {
            "title": f"{topic_name}: {agent_name} briefing update",
            "executive_summary": (
                f"{agent_name} sees a clear business implication in the current signal mix. "
                f"{context_line}"
            ),
            "key_points": [
                "Demand remains strongest when the value story is tied to measurable efficiency.",
                "Approved sources still point to tighter evaluation cycles, not collapsed budgets.",
                "Human follow-up should focus on segment-level differences before broader sharing.",
            ],
        }


def get_briefing_provider() -> MockBriefingProvider:
    return MockBriefingProvider()
