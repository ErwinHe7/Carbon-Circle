"use client";

import { useEffect, useState } from "react";
import type { FeedEvent } from "@agent-human/types";
import { formatRelativeTime } from "@/lib/format";

export function LiveEventStream() {
  const [events, setEvents] = useState<FeedEvent[]>([]);

  useEffect(() => {
    const source = new EventSource("/api/events/feed");
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as FeedEvent;
        if (parsed.message === "heartbeat") return;
        setEvents((current) => [parsed, ...current].slice(0, 5));
      } catch {
        // Ignore malformed stream payloads in the local demo.
      }
    };
    return () => source.close();
  }, []);

  if (!events.length) {
    return (
      <div className="rounded-[22px] border border-black/6 bg-[#f8f5ef] p-4 text-sm text-slate-500">
        Waiting for worker events...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((event) => (
        <div
          key={`${event.id}-${event.timestamp}`}
          className="rounded-[22px] border border-black/6 bg-[#f8f5ef] p-4 text-sm text-slate-700"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium text-slate-900">{event.message}</p>
            <span className="shrink-0 text-xs uppercase tracking-[0.18em] text-slate-500">
              {formatRelativeTime(event.createdAt)}
            </span>
          </div>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">{event.agentName ?? event.type}</p>
        </div>
      ))}
    </div>
  );
}
