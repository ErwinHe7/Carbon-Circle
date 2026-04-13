import Link from "next/link";
import { Card } from "@/components/product-ui";
import type { TopicSummary } from "@/lib/agent-types";
import { formatCompactNumber, truncateText } from "@/lib/format";

export function TopicCommunityCard({
  topic,
  briefCount,
}: {
  topic: TopicSummary;
  briefCount: number;
}) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-4">
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: topic.color }}
        />
        <span className="text-sm text-slate-500">
          {formatCompactNumber(topic.followerCount)} following
        </span>
      </div>
      <Link
        href={`/topics/${topic.slug}`}
        className="display-text mt-5 block text-2xl font-semibold text-slate-950 transition hover:text-slate-700"
      >
        {topic.name}
      </Link>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        {truncateText(topic.description, 100)}
      </p>
      <div className="mt-5 flex items-center justify-between border-t border-black/6 pt-4 text-sm text-slate-500">
        <span>{briefCount} briefs</span>
        <Link href={`/topics/${topic.slug}`} className="font-medium text-slate-700 hover:text-slate-950">
          View community
        </Link>
      </div>
    </Card>
  );
}
