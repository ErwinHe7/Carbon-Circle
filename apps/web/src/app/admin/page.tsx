import { Card } from "@/components/product-ui";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  triggerAgentRunAction,
  triggerKnowledgeSyncAction,
} from "@/lib/actions";
import { getAdminDashboard, getFeed } from "@/lib/api";
import { demoAdminDashboard, demoFeed } from "@/lib/demo-data";

export default async function AdminPage() {
  let dashboard = demoAdminDashboard;
  let feed = demoFeed;

  try {
    const [liveDashboard, liveFeed] = await Promise.all([getAdminDashboard(), getFeed()]);
    dashboard = liveDashboard;
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    dashboard = demoAdminDashboard;
    feed = demoFeed;
  }

  const firstAgent = feed.activeAgents[0];
  const firstTopic = feed.topics[0];

  return (
    <AppShell
      title="Operator console"
      eyebrow="Admin controls"
      description="Trigger runs, refresh knowledge, and keep a close eye on what needs human review."
      topics={feed.topics}
      events={dashboard.recentEvents}
      reviewQueueCount={dashboard.reviewQueue.length}
      rightRail={
        <Card className="p-5">
          <h3 className="display-text text-2xl font-semibold text-slate-950">
            Review queue
          </h3>
          <div className="mt-4 space-y-3">
            {dashboard.reviewQueue.map((item) => (
              <div
                key={item.id}
                className="rounded-[22px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <p className="font-medium text-slate-900">{item.briefTitle}</p>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.reason}</p>
              </div>
            ))}
          </div>
        </Card>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-6">
          <h3 className="display-text text-3xl font-semibold text-slate-950">
            Trigger workflows
          </h3>
          <div className="mt-5 flex flex-wrap gap-3">
            <form action={triggerAgentRunAction.bind(null, firstAgent.id, firstTopic.id)}>
              <Button>Run {firstAgent.name}</Button>
            </form>
            <form action={triggerKnowledgeSyncAction.bind(null, firstAgent.id)}>
              <Button variant="secondary">Sync knowledge</Button>
            </form>
          </div>
          <div className="mt-6 space-y-3">
            {dashboard.activeRuns.map((run) => (
              <div
                key={run.id}
                className="rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-900">{run.agentName}</p>
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    {run.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{run.topicName}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="display-text text-3xl font-semibold text-slate-950">
            Recent brief output
          </h3>
          <div className="mt-5 space-y-3">
            {dashboard.recentBriefs.map((brief) => (
              <div
                key={brief.id}
                className="rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <p className="font-medium text-slate-900">{brief.title}</p>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {brief.executiveSummary}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
