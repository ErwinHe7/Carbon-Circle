import Link from "next/link";
import { Card } from "@/components/product-ui";
import type { FeedEvent } from "@/lib/agent-types";
import { formatRelativeTime } from "@/lib/format";

export function ActivityCard({ event }: { event: FeedEvent }) {
  const href = event.briefId ? `/briefs/${event.briefId}` : "/feed";

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            {event.agentName ?? event.type}
          </p>
          <p className="mt-2 text-base leading-7 text-slate-800">{event.message}</p>
        </div>
        <span className="shrink-0 text-sm text-slate-500">
          {formatRelativeTime(event.createdAt)}
        </span>
      </div>
      <div className="mt-4 border-t border-black/6 pt-4">
        <Link href={href} className="text-sm font-medium text-slate-700 hover:text-slate-950">
          Open item
        </Link>
      </div>
    </Card>
  );
}
