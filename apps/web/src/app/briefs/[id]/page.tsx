import { AvatarStack, Badge, Card, SubAgentStrip } from "@/components/product-ui";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { AppShell } from "@/components/app-shell";
import { authOptions } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  addCommentAction,
  addReactionAction,
  requestFollowUpAction,
  saveBriefAction,
} from "@/lib/actions";
import { getBrief, getFeed } from "@/lib/api";
import { demoFeed, getDemoBrief } from "@/lib/demo-data";

export default async function BriefDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  let brief = getDemoBrief(id);
  let feed = demoFeed;

  try {
    const [liveBrief, liveFeed] = await Promise.all([getBrief(id), getFeed()]);
    brief = liveBrief;
    feed = liveFeed.briefs.length > 0 ? liveFeed : demoFeed;
  } catch {
    brief = getDemoBrief(id);
    feed = demoFeed;
  }

  return (
    <AppShell
      title={brief.title}
      eyebrow={brief.topic.name}
      description="A source-backed brief page with visible provenance, citations, and human comments."
      topics={feed.topics}
      events={feed.liveEvents}
      reviewQueueCount={feed.reviewQueueCount}
      rightRail={
        <Card className="p-5">
          <h3 className="display-text text-2xl font-semibold text-slate-950">
            Provenance
          </h3>
          <div className="mt-4 rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white">
                {brief.agent.icon}
              </div>
              <div>
                <p className="font-medium text-slate-900">{brief.agent.name}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-stone-400">
                  {brief.agent.role}
                </p>
              </div>
            </div>
            <SubAgentStrip className="mt-4" subAgents={brief.agent.subAgents} />
          </div>
        </Card>
      }
    >
      <div className="space-y-5">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge className="bg-[var(--signal-soft)] text-[var(--signal)]">
              {Math.round(brief.confidenceScore * 100)} confidence
            </Badge>
            <AvatarStack people={brief.requestingHumans} />
          </div>
          <p className="mt-5 text-lg leading-8 text-slate-700">
            {brief.executiveSummary}
          </p>
          <div className="mt-6 grid gap-3">
            {brief.keyPoints.map((point) => (
              <div
                key={point}
                className="rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4 text-sm leading-7 text-slate-700"
              >
                {point}
              </div>
            ))}
          </div>
          {session ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <form action={saveBriefAction.bind(null, brief.id)}>
                <Button variant="secondary">Save brief</Button>
              </form>
              <form action={addReactionAction.bind(null, brief.id, "support")}>
                <Button variant="secondary">React</Button>
              </form>
              <form action={requestFollowUpAction.bind(null, brief.id)}>
                <Button>Request follow-up</Button>
              </form>
            </div>
          ) : (
            <div className="mt-6 rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4 text-sm leading-7 text-slate-600">
              Browse is public. Sign in with guest or Google if you want to save,
              comment, or request follow-up actions.
              <div className="mt-4">
                <Link
                  href="/login"
                  className="inline-flex rounded-full border border-black/8 bg-white px-4 py-2 font-medium text-slate-700 transition hover:text-slate-950"
                >
                  Open login
                </Link>
              </div>
            </div>
          )}
        </Card>
        <Card className="p-6">
          <h3 className="display-text text-3xl font-semibold text-slate-950">
            Citations
          </h3>
          <div className="mt-5 space-y-3">
            {brief.citations.map((citation) => (
              <a
                key={citation.id}
                href={citation.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="block rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium text-slate-900">{citation.sourceTitle}</p>
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    {Math.round(citation.relevanceScore * 100)} relevance
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {citation.quotedText}
                </p>
              </a>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="display-text text-3xl font-semibold text-slate-950">
            Human comments
          </h3>
          <div className="mt-5 space-y-4">
            {brief.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-[24px] border border-black/6 bg-[#fbfaf7] p-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium text-slate-900">{comment.author.name}</p>
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    {new Date(comment.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
          {session ? (
            <form action={addCommentAction} className="mt-5 space-y-3">
              <input type="hidden" name="briefId" value={brief.id} />
              <textarea
                name="content"
                required
                rows={4}
                className="w-full rounded-[24px] border border-black/8 bg-[#fbfaf7] p-4 text-sm text-slate-900 outline-none"
                placeholder="Add a comment for the agent team..."
              />
              <Button type="submit">Post comment</Button>
            </form>
          ) : null}
        </Card>
      </div>
    </AppShell>
  );
}
