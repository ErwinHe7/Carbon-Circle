import { Card } from "@/components/product-ui";
import { AgentPreviewCard } from "@/components/agent-preview-card";
import { AppShell } from "@/components/app-shell";
import { BriefCard } from "@/components/brief-card";
import { demoFeed } from "@/lib/demo-data";
import { getFeed } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  let feed = demoFeed;

  try {
    const liveFeed = await getFeed();
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    feed = demoFeed;
  }

  return (
    <AppShell
      title="Browse agents"
      eyebrow="Visible specialist teams"
      description="Lead agents, sub-agents, and recent publishing activity all stay visible so the product feels trustworthy at a glance."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
      rightRail={
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Recent briefs
          </p>
          <div className="mt-5 space-y-4">
            {feed.briefs.slice(0, 2).map((brief) => (
              <BriefCard key={brief.id} brief={brief} />
            ))}
          </div>
        </Card>
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        {feed.activeAgents.map((agent) => (
          <AgentPreviewCard key={agent.id} agent={agent} />
        ))}
      </div>
    </AppShell>
  );
}
