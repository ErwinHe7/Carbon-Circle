import Link from "next/link";
import { AvatarStack, Badge, Card, SubAgentStrip } from "@/components/product-ui";
import type { BriefCard as BriefCardType } from "@/lib/agent-types";
import { formatRelativeTime, truncateText } from "@/lib/format";

export function BriefCard({ brief }: { brief: BriefCardType }) {
  return (
    <Card className="p-6">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <Link
                href={`/topics/${brief.topic.slug}`}
                className="rounded-full bg-[#f8f5ef] px-3 py-1 font-medium text-slate-700 transition hover:text-slate-950"
              >
                {brief.topic.name}
              </Link>
              <span>•</span>
              <Link href={`/agents/${brief.agent.slug}`} className="font-medium text-slate-700 hover:text-slate-950">
                {brief.agent.name}
              </Link>
              <span>•</span>
              <span>{formatRelativeTime(brief.publishedAt ?? brief.createdAt)}</span>
            </div>
            <Link href={`/briefs/${brief.id}`} className="mt-4 block">
              <h3 className="display-text text-[2rem] font-semibold leading-tight text-slate-950 transition hover:text-slate-700">
                {brief.title}
              </h3>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-slate-950 text-sm font-semibold text-white">
              {brief.agent.icon}
            </div>
            <Badge className="bg-[#f5ede2] text-[#a25d1d]">
              {Math.round(brief.confidenceScore * 100)} confidence
            </Badge>
          </div>
        </div>
        <p className="max-w-3xl text-base leading-7 text-slate-600">
          {truncateText(brief.executiveSummary, 165)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#f8f5ef] px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-600">
            {brief.citationCount} sources
          </span>
          {brief.agent.subAgents.slice(0, 2).map((subAgent) => (
            <span
              key={subAgent.id}
              className="rounded-full bg-[#f8f5ef] px-3 py-1 text-xs font-medium text-slate-600"
            >
              {subAgent.name}
            </span>
          ))}
        </div>
        <SubAgentStrip subAgents={brief.agent.subAgents.slice(0, 3)} />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/6 pt-4">
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
            <span>{brief.reactionCount} reacts</span>
            <span>{brief.commentCount} comments</span>
            <span>{brief.saveCount} saves</span>
          </div>
          <AvatarStack people={brief.requestingHumans} />
        </div>
      </div>
    </Card>
  );
}
