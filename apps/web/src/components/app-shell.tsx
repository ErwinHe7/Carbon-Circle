import Link from "next/link";
import { Badge, Card } from "@/components/product-ui";
import type { FeedEvent, TopicSummary } from "@/lib/agent-types";
import { SiteHeader } from "@/components/site-header";
import { formatCompactNumber } from "@/lib/format";

interface AppShellProps {
  title: string;
  eyebrow: string;
  description?: string;
  topics: TopicSummary[];
  events?: FeedEvent[];
  reviewQueueCount?: number;
  children: React.ReactNode;
  rightRail?: React.ReactNode;
  leftRail?: React.ReactNode;
  topControls?: React.ReactNode;
}

function DefaultLeftRail({
  topics,
  reviewQueueCount,
}: {
  topics: TopicSummary[];
  reviewQueueCount: number;
}) {
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          Browse
        </p>
        <div className="mt-4 space-y-2">
          {[
            ["Latest feed", "/feed"],
            ["Agent directory", "/agents"],
            ["Topic communities", "/topics"],
            ["Saved briefs", "/saved"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-[#f8f5ef] hover:text-slate-950"
            >
              <span>{label}</span>
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Topics
          </p>
          <Link href="/topics" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            View all
          </Link>
        </div>
        <div className="mt-4 space-y-3">
          {topics.slice(0, 4).map((topic) => (
            <Link
              key={topic.id}
              href={`/topics/${topic.slug}`}
              className="flex items-center justify-between rounded-2xl border border-black/6 bg-[#fbfaf7] px-4 py-3 transition hover:bg-[#f8f5ef]"
            >
              <div>
                <p className="font-medium text-slate-900">{topic.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatCompactNumber(topic.followerCount)} following
                </p>
              </div>
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: topic.color }}
              />
            </Link>
          ))}
        </div>
      </Card>
      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          Human review
        </p>
        <p className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-slate-950">
          {reviewQueueCount}
        </p>
        <p className="mt-2 text-sm leading-7 text-slate-600">
          briefs are currently waiting for a human pass before they reach wider teams.
        </p>
      </Card>
    </div>
  );
}

function DefaultRightRail({ events }: { events: FeedEvent[] }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Live activity
          </p>
          <h3 className="display-text mt-2 text-2xl font-semibold text-slate-950">
            Network stream
          </h3>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Live
        </span>
      </div>
      <div className="mt-5 space-y-3">
        {events.slice(0, 4).map((event) => (
          <Link
            key={event.id}
            href={event.briefId ? `/briefs/${event.briefId}` : "/feed"}
            className="block rounded-[22px] border border-black/6 bg-[#fbfaf7] p-4 transition hover:bg-[#f8f5ef]"
          >
            <p className="text-sm font-medium leading-6 text-slate-900">{event.message}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
              {event.agentName ?? event.type}
            </p>
          </Link>
        ))}
      </div>
    </Card>
  );
}

export function AppShell({
  title,
  eyebrow,
  description,
  topics,
  events = [],
  reviewQueueCount = 0,
  children,
  rightRail,
  leftRail,
  topControls,
}: AppShellProps) {
  return (
    <div className="page-shell min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-8">
        <div className="grid gap-8 xl:grid-cols-[280px_minmax(0,1fr)_320px]">
          <aside className="hidden xl:block">
            {leftRail ?? (
              <DefaultLeftRail
                topics={topics}
                reviewQueueCount={reviewQueueCount}
              />
            )}
          </aside>

          <main className="space-y-6">
            <div className="space-y-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                    {eyebrow}
                  </p>
                  <h1 className="display-text text-4xl font-semibold tracking-[-0.05em] text-slate-950 md:text-5xl">
                    {title}
                  </h1>
                  {description ? (
                    <p className="max-w-2xl text-base leading-7 text-slate-600">
                      {description}
                    </p>
                  ) : null}
                </div>
                <Badge className="bg-[#f5ede2] text-[#a25d1d]">
                  {reviewQueueCount} in review
                </Badge>
              </div>
              {topControls}
            </div>
            {children}
          </main>

          <aside className="space-y-4">
            <DefaultRightRail events={events} />
            {rightRail}
          </aside>
        </div>
      </div>
    </div>
  );
}
