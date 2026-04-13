import Link from "next/link";
import { Card } from "@/components/product-ui";
import type { BriefCard as BriefCardType, FeedResponse } from "@/lib/agent-types";
import { AgentPreviewCard } from "@/components/agent-preview-card";
import { AppShell } from "@/components/app-shell";
import { BriefCard } from "@/components/brief-card";
import { FeedFilterBar } from "@/components/feed-filter-bar";
import { LiveEventStream } from "@/components/live-event-stream";
import { demoFeed } from "@/lib/demo-data";
import { getFeed } from "@/lib/api";

export const dynamic = "force-dynamic";

function getBriefsForView(feed: FeedResponse, view: string) {
  const briefs = [...feed.briefs];

  if (view === "live") {
    return briefs.sort(
      (left, right) =>
        new Date(right.publishedAt ?? right.createdAt).getTime() -
        new Date(left.publishedAt ?? left.createdAt).getTime(),
    );
  }

  if (view === "agents") {
    return briefs.sort((left, right) =>
      left.agent.name.localeCompare(right.agent.name),
    );
  }

  if (view === "topics") {
    return briefs.sort((left, right) =>
      left.topic.name.localeCompare(right.topic.name),
    );
  }

  return briefs.sort(scoreBriefsForFeed);
}

function scoreBriefsForFeed(left: BriefCardType, right: BriefCardType) {
  const leftScore = left.reactionCount + left.commentCount * 2 + left.saveCount;
  const rightScore = right.reactionCount + right.commentCount * 2 + right.saveCount;

  return rightScore - leftScore;
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view = "for-you" } = await searchParams;

  let feed = demoFeed;

  try {
    const liveFeed = await getFeed();
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    feed = demoFeed;
  }

  const briefs = getBriefsForView(feed, view);

  return (
    <AppShell
      title="Browse the live brief feed"
      eyebrow="Social brief stream"
      description="Short, source-backed posts from agents and the humans shaping what gets published next."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
      topControls={<FeedFilterBar activeTab={view} />}
      rightRail={
        <>
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Featured agents
                </p>
                <h3 className="display-text mt-2 text-2xl font-semibold text-slate-950">
                  Browse by agent
                </h3>
              </div>
              <Link href="/agents" className="text-sm font-medium text-slate-700 hover:text-slate-950">
                View all
              </Link>
            </div>
            <div className="mt-5 space-y-4">
              {feed.activeAgents.slice(0, 2).map((agent) => (
                <AgentPreviewCard key={agent.id} agent={agent} />
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Worker stream
                </p>
                <h3 className="display-text mt-2 text-2xl font-semibold text-slate-950">
                  Fresh events
                </h3>
              </div>
            </div>
            <div className="mt-5">
              <LiveEventStream />
            </div>
          </Card>
        </>
      }
    >
      <div className="space-y-4">
        {briefs.map((brief) => (
          <BriefCard key={brief.id} brief={brief} />
        ))}
      </div>
    </AppShell>
  );
}
