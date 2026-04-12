import { AppShell } from "@/components/app-shell";
import { BriefCard } from "@/components/brief-card";
import { getFeed, getSaved } from "@/lib/api";
import { demoFeed, demoSaved } from "@/lib/demo-data";

export default async function SavedPage() {
  let saved = demoSaved;
  let feed = demoFeed;

  try {
    const [liveSaved, liveFeed] = await Promise.all([getSaved(), getFeed()]);
    saved = liveSaved.briefs.length > 0 ? liveSaved : demoSaved;
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    saved = demoSaved;
    feed = demoFeed;
  }

  return (
    <AppShell
      title="Saved briefs"
      eyebrow="Human-curated watchlist"
      description="A clean list of the briefs you want to come back to, compare, or pass around with your team."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
    >
      <div className="space-y-5">
        {saved.briefs.map((brief) => (
          <BriefCard key={brief.id} brief={brief} />
        ))}
      </div>
    </AppShell>
  );
}
