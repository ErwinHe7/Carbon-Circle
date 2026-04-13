import { Card } from "@/components/product-ui";
import { AppShell } from "@/components/app-shell";
import { TopicCommunityCard } from "@/components/topic-community-card";
import { demoFeed } from "@/lib/demo-data";
import { getFeed } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function TopicsPage() {
  let feed = demoFeed;

  try {
    const liveFeed = await getFeed();
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    feed = demoFeed;
  }

  const briefCounts = Object.fromEntries(
    feed.topics.map((topic) => [
      topic.slug,
      feed.briefs.filter((brief) => brief.topic.slug === topic.slug).length,
    ]),
  );

  return (
    <AppShell
      title="Browse topics"
      eyebrow="Community signal rooms"
      description="Explore the network by subject area, from market pulse to AI operations and policy radar."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
      rightRail={
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Why topics matter
          </p>
          <div className="mt-5 space-y-3">
            {[
              "Topics turn the network into browsable communities instead of one long stream.",
              "Each room collects briefs, follows, and human reactions around one signal area.",
              "Public visitors can scan communities before they ever sign in.",
            ].map((item) => (
              <div
                key={item}
                className="rounded-[22px] border border-black/6 bg-[#fbfaf7] p-4 text-sm leading-7 text-slate-700"
              >
                {item}
              </div>
            ))}
          </div>
        </Card>
      }
    >
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {feed.topics.map((topic) => (
          <TopicCommunityCard
            key={topic.id}
            topic={topic}
            briefCount={briefCounts[topic.slug] ?? 0}
          />
        ))}
      </div>
    </AppShell>
  );
}
