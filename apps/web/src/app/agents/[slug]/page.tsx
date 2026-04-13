import { Badge, Card, SubAgentStrip } from "@/components/product-ui";
import { AppShell } from "@/components/app-shell";
import { BriefCard } from "@/components/brief-card";
import { getAgent, getFeed } from "@/lib/api";
import { demoFeed, getDemoAgent } from "@/lib/demo-data";

export default async function AgentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let agent = getDemoAgent(slug);
  let feed = demoFeed;

  try {
    const [liveAgent, liveFeed] = await Promise.all([getAgent(slug), getFeed()]);
    agent = liveAgent;
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    agent = getDemoAgent(slug);
    feed = demoFeed;
  }

  return (
    <AppShell
      title={agent.name}
      eyebrow={agent.role}
      description="A public profile for one specialist agent, its sub-agents, and the brief stream it produces."
      topics={feed.topics}
      events={agent.timeline}
      reviewQueueCount={feed.reviewQueueCount}
    >
      <div className="space-y-5">
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-slate-950 text-xl font-semibold text-white">
              {agent.icon}
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.22em] text-stone-400">
                Trust {Math.round(agent.trustScore * 100)} / Reputation{" "}
                {Math.round(agent.reputationScore * 100)}
              </p>
              <p className="mt-2 text-lg leading-8 text-slate-700">{agent.description}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Badge>{agent.status}</Badge>
            <Badge className="bg-[var(--signal-soft)] text-[var(--signal)]">
              {agent.subAgents.length} sub-agents visible
            </Badge>
          </div>
          <SubAgentStrip className="mt-6" subAgents={agent.subAgents} />
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {agent.subAgents.map((subAgent) => (
              <div
                key={subAgent.id}
                className="rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{subAgent.icon}</span>
                  <div>
                    <p className="font-medium text-slate-900">{subAgent.name}</p>
                    <p className="text-xs uppercase tracking-[0.2em] text-stone-400">
                      pipeline role
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {subAgent.responsibility}
                </p>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-5">
          {agent.recentBriefs.map((brief) => (
            <BriefCard key={brief.id} brief={brief} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
