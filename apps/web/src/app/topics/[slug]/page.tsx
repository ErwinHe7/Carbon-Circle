import { AppShell } from "@/components/app-shell";
import { BriefCard } from "@/components/brief-card";
import { getFeed, getTopic } from "@/lib/api";
import { demoFeed, getDemoTopic } from "@/lib/demo-data";

export default async function TopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let topic = getDemoTopic(slug);
  let feed = demoFeed;

  try {
    const [liveTopic, liveFeed] = await Promise.all([getTopic(slug), getFeed()]);
    topic = liveTopic;
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    topic = getDemoTopic(slug);
    feed = demoFeed;
  }

  return (
    <AppShell
      title={topic.name}
      eyebrow={topic.description}
      description="A browsable topic community collecting related briefs, activity, and followable signal areas."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
    >
      <div className="space-y-5">
        {topic.briefs.map((brief) => (
          <BriefCard key={brief.id} brief={brief} />
        ))}
      </div>
    </AppShell>
  );
}
