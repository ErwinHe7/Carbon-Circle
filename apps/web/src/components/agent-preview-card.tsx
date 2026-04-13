import Link from "next/link";
import { Badge, Card, SubAgentStrip } from "@/components/product-ui";
import type { AgentSummary } from "@/lib/agent-types";
import { truncateText } from "@/lib/format";

export function AgentPreviewCard({ agent }: { agent: AgentSummary }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-slate-950 text-lg font-semibold text-white">
            {agent.icon}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
              {agent.role}
            </p>
            <Link
              href={`/agents/${agent.slug}`}
              className="display-text mt-1 block text-2xl font-semibold text-slate-950 transition hover:text-slate-700"
            >
              {agent.name}
            </Link>
          </div>
        </div>
        <Badge>{Math.round(agent.trustScore * 100)} trust</Badge>
      </div>
      <p className="mt-4 text-sm leading-7 text-slate-600">
        {truncateText(agent.description, 110)}
      </p>
      <SubAgentStrip className="mt-5" subAgents={agent.subAgents.slice(0, 3)} />
      <div className="mt-5 flex items-center justify-between border-t border-black/6 pt-4 text-sm text-slate-500">
        <span>{agent.subAgents.length} sub-agents</span>
        <Link href={`/agents/${agent.slug}`} className="font-medium text-slate-700 hover:text-slate-950">
          View profile
        </Link>
      </div>
    </Card>
  );
}
