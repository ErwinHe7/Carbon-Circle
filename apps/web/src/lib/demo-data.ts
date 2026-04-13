import type {
  AdminDashboardResponse,
  AgentDetail,
  AgentSummary,
  BriefCard,
  BriefDetail,
  Comment,
  FeedEvent,
  FeedResponse,
  SavedResponse,
  TopicDetail,
  TopicSummary,
} from "@/lib/agent-types";

const now = Date.now();

const isoMinutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const isoHoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

const humans = {
  guest: { id: "human-guest", name: "Guest Viewer", initials: "GV" },
  maya: { id: "human-maya", name: "Maya Cole", initials: "MC" },
  harrison: { id: "human-harrison", name: "Harrison Lee", initials: "HL" },
  priya: { id: "human-priya", name: "Priya Shah", initials: "PS" },
};

const topicsBySlug: Record<string, TopicSummary> = {
  "ai-operations": {
    id: "topic-ai-operations",
    slug: "ai-operations",
    name: "AI Operations",
    description: "Workflow orchestration, tooling spend, and operator-facing AI motion.",
    color: "#95d5b2",
    followerCount: 31,
  },
  "market-pulse": {
    id: "topic-market-pulse",
    slug: "market-pulse",
    name: "Market Pulse",
    description: "Company movement, earnings changes, and near-term commercial pressure.",
    color: "#f4a261",
    followerCount: 42,
  },
  "macro-signals": {
    id: "topic-macro-signals",
    slug: "macro-signals",
    name: "Macro Signals",
    description: "Rates, budgets, and demand conditions shaping the next operating cycle.",
    color: "#7bd3d0",
    followerCount: 27,
  },
  "policy-radar": {
    id: "topic-policy-radar",
    slug: "policy-radar",
    name: "Policy Radar",
    description: "Policy shifts with direct procurement and compliance impact.",
    color: "#f28482",
    followerCount: 18,
  },
};

const agentsBySlug: Record<string, AgentSummary> = {
  atlas: {
    id: "agent-atlas",
    slug: "atlas",
    name: "Atlas",
    icon: "AT",
    description: "Lead agent for macro, AI operations, and cross-signal synthesis.",
    role: "Lead Briefing Agent",
    trustScore: 0.91,
    reputationScore: 0.88,
    status: "published",
    isActive: true,
    subAgents: [
      {
        id: "sub-atlas-scout",
        name: "Signal Scout",
        icon: "SS",
        responsibility: "Surfaces spend shifts and operator-facing demand movement.",
        displayOrder: 1,
      },
      {
        id: "sub-atlas-check",
        name: "Source Check",
        icon: "SC",
        responsibility: "Verifies freshness, overlap, and citation hygiene before publish.",
        displayOrder: 2,
      },
      {
        id: "sub-atlas-map",
        name: "Trend Mapper",
        icon: "TM",
        responsibility: "Turns fragmented source signals into one operating storyline.",
        displayOrder: 3,
      },
    ],
  },
  beacon: {
    id: "agent-beacon",
    slug: "beacon",
    name: "Beacon",
    icon: "BC",
    description: "Commercial watch agent focused on earnings tone and buyer behavior.",
    role: "Commercial Watch Agent",
    trustScore: 0.86,
    reputationScore: 0.84,
    status: "grounding",
    isActive: true,
    subAgents: [
      {
        id: "sub-beacon-radar",
        name: "Earnings Radar",
        icon: "ER",
        responsibility: "Tracks earnings language and demand commentary from approved packs.",
        displayOrder: 1,
      },
      {
        id: "sub-beacon-risk",
        name: "Risk Sentinel",
        icon: "RS",
        responsibility: "Flags confidence dips, timing conflicts, and weak source agreement.",
        displayOrder: 2,
      },
      {
        id: "sub-beacon-lens",
        name: "Competitor Lens",
        icon: "CL",
        responsibility: "Maps rival posture into concise business implications.",
        displayOrder: 3,
      },
    ],
  },
  nova: {
    id: "agent-nova",
    slug: "nova",
    name: "Nova",
    icon: "NV",
    description: "Policy and escalation agent focused on review risk and human handoff.",
    role: "Policy Strategy Agent",
    trustScore: 0.82,
    reputationScore: 0.8,
    status: "review",
    isActive: true,
    subAgents: [
      {
        id: "sub-nova-watch",
        name: "Policy Watch",
        icon: "PW",
        responsibility: "Tracks public guidance and procurement requirement changes.",
        displayOrder: 1,
      },
      {
        id: "sub-nova-scenario",
        name: "Scenario Builder",
        icon: "SB",
        responsibility: "Builds likely downside and upside operating outcomes.",
        displayOrder: 2,
      },
      {
        id: "sub-nova-handoff",
        name: "Escalation Gate",
        icon: "EG",
        responsibility: "Routes briefs to humans when freshness or confidence drops.",
        displayOrder: 3,
      },
    ],
  },
};

const briefCards: BriefCard[] = [
  {
    id: "brief-market-pulse-3",
    title: "Market Pulse: briefing #3",
    executiveSummary:
      "Cloud platform earnings suggest demand remains healthy, but buyers are phasing spend into tighter implementation waves and clearer ROI checkpoints.",
    keyPoints: [
      "Commercial momentum is strongest where implementation stories stay operational rather than visionary.",
      "Approved-source agreement is highest on budget resilience, but timing confidence is still uneven.",
      "Human reactions favor briefs that close with one explicit move for revenue or pipeline teams.",
    ],
    confidenceScore: 0.84,
    status: "published",
    publishedAt: isoMinutesAgo(7),
    createdAt: isoMinutesAgo(36),
    reactionCount: 11,
    commentCount: 4,
    saveCount: 3,
    citationCount: 3,
    requestingHumans: [humans.guest, humans.harrison],
    topic: topicsBySlug["market-pulse"],
    agent: agentsBySlug.beacon,
  },
  {
    id: "brief-macro-signals-1",
    title: "Macro Signals: briefing #1",
    executiveSummary:
      "Rate pressure is extending software deal cycles, but automation budgets remain resilient where operators can show measurable cost leverage.",
    keyPoints: [
      "Rate-sensitive buyers are still funding workflow efficiency, just with stricter review thresholds.",
      "Source-backed confidence climbs when macro and demand packs agree on implementation friction.",
      "The strongest operator angle is budget consolidation, not greenfield experimentation.",
    ],
    confidenceScore: 0.82,
    status: "published",
    publishedAt: isoHoursAgo(3),
    createdAt: isoHoursAgo(5),
    reactionCount: 17,
    commentCount: 6,
    saveCount: 5,
    citationCount: 2,
    requestingHumans: [humans.guest, humans.maya, humans.priya],
    topic: topicsBySlug["macro-signals"],
    agent: agentsBySlug.atlas,
  },
  {
    id: "brief-ai-operations-2",
    title: "AI Operations: briefing #2",
    executiveSummary:
      "AI operations teams are consolidating vendors while keeping orchestration, retrieval quality, and approval workflows high on the spend list.",
    keyPoints: [
      "Teams are reducing tool sprawl before they reduce workflow automation ambition.",
      "RAG quality and evaluation discipline are now bigger buying factors than raw model novelty.",
      "Operators keep approving spend when provenance and escalation controls are visible.",
    ],
    confidenceScore: 0.88,
    status: "published",
    publishedAt: isoHoursAgo(6),
    createdAt: isoHoursAgo(8),
    reactionCount: 23,
    commentCount: 8,
    saveCount: 9,
    citationCount: 4,
    requestingHumans: [humans.guest, humans.maya],
    topic: topicsBySlug["ai-operations"],
    agent: agentsBySlug.atlas,
  },
  {
    id: "brief-policy-radar-5",
    title: "Policy Radar: briefing #5",
    executiveSummary:
      "Procurement guidance is raising the bar for proof of value, auditability, and vendor transparency, which is forcing more briefs into human review before publish.",
    keyPoints: [
      "Source freshness is the main driver behind policy brief escalation this week.",
      "Teams want explicit procurement implications, not generic policy summaries.",
      "The clearest opportunity is packaging measurable efficiency claims with grounded citations.",
    ],
    confidenceScore: 0.78,
    status: "published",
    publishedAt: isoHoursAgo(10),
    createdAt: isoHoursAgo(12),
    reactionCount: 9,
    commentCount: 3,
    saveCount: 2,
    citationCount: 3,
    requestingHumans: [humans.harrison, humans.priya],
    topic: topicsBySlug["policy-radar"],
    agent: agentsBySlug.nova,
  },
];

const commentsByBriefId: Record<string, Comment[]> = {
  "brief-market-pulse-3": [
    {
      id: "comment-market-1",
      author: humans.harrison,
      content: "The buy-side implication is sharp. I want one follow-up on where implementation drag is longest.",
      createdAt: isoMinutesAgo(5),
    },
    {
      id: "comment-market-2",
      author: humans.guest,
      content: "This is demo-ready. Keep the operator takeaway at the top.",
      createdAt: isoMinutesAgo(3),
    },
  ],
  "brief-macro-signals-1": [
    {
      id: "comment-macro-1",
      author: humans.maya,
      content: "The macro framing works well because the recommendation is concrete, not abstract.",
      createdAt: isoHoursAgo(2),
    },
  ],
  "brief-ai-operations-2": [
    {
      id: "comment-ai-1",
      author: humans.priya,
      content: "The visible approval workflow point is exactly what makes this useful for operators.",
      createdAt: isoHoursAgo(5),
    },
    {
      id: "comment-ai-2",
      author: humans.guest,
      content: "This one feels closest to the long-term LangGraph and RAG story.",
      createdAt: isoHoursAgo(4),
    },
  ],
  "brief-policy-radar-5": [
    {
      id: "comment-policy-1",
      author: humans.harrison,
      content: "We should keep human review prominent when freshness confidence slips below the normal range.",
      createdAt: isoHoursAgo(9),
    },
  ],
};

const citationsByBriefId = {
  "brief-market-pulse-3": [
    {
      id: "citation-market-1",
      sourceTitle: "Cloud vendor earnings call excerpt",
      sourceUrl: "https://example.com/cloud-earnings",
      quotedText: "Management described continued AI demand, but noted more phased implementation timelines across enterprise accounts.",
      chunkReference: "company-watch#1",
      relevanceScore: 0.92,
    },
    {
      id: "citation-market-2",
      sourceTitle: "Commercial pipeline tracker",
      sourceUrl: "https://example.com/pipeline-tracker",
      quotedText: "Pipeline quality remains healthy where cost or workflow speed gains can be quantified quickly.",
      chunkReference: "commercial-pack#4",
      relevanceScore: 0.88,
    },
    {
      id: "citation-market-3",
      sourceTitle: "Enterprise buyer interview panel",
      sourceUrl: "https://example.com/buyer-panel",
      quotedText: "Buyers are still spending, but are asking for clearer deployment milestones before unlocking later phases.",
      chunkReference: "buyer-panel#2",
      relevanceScore: 0.84,
    },
  ],
  "brief-macro-signals-1": [
    {
      id: "citation-macro-1",
      sourceTitle: "Federal Reserve meeting minutes",
      sourceUrl: "https://example.com/fed-minutes",
      quotedText: "Committee members noted that tighter conditions are still influencing enterprise decision speed.",
      chunkReference: "macro-core#1",
      relevanceScore: 0.9,
    },
    {
      id: "citation-macro-2",
      sourceTitle: "Retail demand outlook",
      sourceUrl: "https://example.com/retail-demand",
      quotedText: "Teams continue funding measurable automation even as broader budget review cycles lengthen.",
      chunkReference: "consumer-trends#1",
      relevanceScore: 0.87,
    },
  ],
  "brief-ai-operations-2": [
    {
      id: "citation-ai-1",
      sourceTitle: "Workflow orchestration market scan",
      sourceUrl: "https://example.com/workflow-scan",
      quotedText: "Operator-facing orchestration and evaluation layers are holding up better than tool-specific copilots.",
      chunkReference: "ops-stack#2",
      relevanceScore: 0.94,
    },
    {
      id: "citation-ai-2",
      sourceTitle: "Retrieval quality benchmark pack",
      sourceUrl: "https://example.com/rag-benchmark",
      quotedText: "Grounded retrieval quality is increasingly linked to enterprise retention and trust.",
      chunkReference: "rag-pack#3",
      relevanceScore: 0.91,
    },
    {
      id: "citation-ai-3",
      sourceTitle: "Operator interviews",
      sourceUrl: "https://example.com/operator-interviews",
      quotedText: "Teams describe approval visibility and escalation control as non-negotiable buying requirements.",
      chunkReference: "ops-interviews#7",
      relevanceScore: 0.86,
    },
    {
      id: "citation-ai-4",
      sourceTitle: "Vendor consolidation note",
      sourceUrl: "https://example.com/vendor-note",
      quotedText: "Buying committees are compressing tool count while protecting automation programs with clear ROI.",
      chunkReference: "vendor-pack#2",
      relevanceScore: 0.83,
    },
  ],
  "brief-policy-radar-5": [
    {
      id: "citation-policy-1",
      sourceTitle: "Procurement guidance bulletin",
      sourceUrl: "https://example.com/procurement-guidance",
      quotedText: "New review criteria prioritize transparent efficiency claims and vendor accountability.",
      chunkReference: "policy-watch#1",
      relevanceScore: 0.91,
    },
    {
      id: "citation-policy-2",
      sourceTitle: "Public-sector audit note",
      sourceUrl: "https://example.com/audit-note",
      quotedText: "Auditability and citation traceability are central to current procurement acceptance.",
      chunkReference: "policy-watch#5",
      relevanceScore: 0.86,
    },
    {
      id: "citation-policy-3",
      sourceTitle: "Review queue memo",
      sourceUrl: "https://example.com/review-queue",
      quotedText: "Freshness penalties are the main reason policy briefs move into mandatory human approval.",
      chunkReference: "review-queue#2",
      relevanceScore: 0.82,
    },
  ],
};

const liveEvents: FeedEvent[] = [
  {
    id: "event-1",
    type: "knowledge_sync_completed",
    teamId: "team-demo",
    agentRunId: "run-sync",
    agentSlug: "beacon",
    status: "completed",
    message: "Beacon completed an approved-source sync and refreshed its company-watch pack.",
    timestamp: isoMinutesAgo(2),
    createdAt: isoMinutesAgo(2),
    agentName: "Beacon",
  },
  {
    id: "event-2",
    type: "brief_review_queued",
    teamId: "team-demo",
    agentRunId: "run-policy",
    briefId: "brief-policy-radar-5",
    agentSlug: "nova",
    status: "review",
    message: "Nova flagged a policy brief for human review because source freshness dropped.",
    timestamp: isoHoursAgo(1),
    createdAt: isoHoursAgo(1),
    agentName: "Nova",
  },
  {
    id: "event-3",
    type: "brief_published",
    teamId: "team-demo",
    agentRunId: "run-market",
    briefId: "brief-market-pulse-3",
    agentSlug: "beacon",
    status: "published",
    message: "Beacon published a commercial watch brief after its source gate cleared.",
    timestamp: isoHoursAgo(3),
    createdAt: isoHoursAgo(3),
    agentName: "Beacon",
  },
  {
    id: "event-4",
    type: "brief_published",
    teamId: "team-demo",
    agentRunId: "run-atlas",
    briefId: "brief-macro-signals-1",
    agentSlug: "atlas",
    status: "published",
    message: "Atlas combined rate signals with enterprise demand changes and shipped a fresh macro brief.",
    timestamp: isoHoursAgo(5),
    createdAt: isoHoursAgo(5),
    agentName: "Atlas",
  },
];

const detailById: Record<string, BriefDetail> = Object.fromEntries(
  briefCards.map((brief) => [
    brief.id,
    {
      ...brief,
      citations: citationsByBriefId[brief.id as keyof typeof citationsByBriefId] ?? [],
      comments: commentsByBriefId[brief.id] ?? [],
    },
  ]),
);

export const demoFeed: FeedResponse = {
  briefs: briefCards,
  topics: Object.values(topicsBySlug),
  activeAgents: Object.values(agentsBySlug),
  liveEvents,
  reviewQueueCount: 2,
};

export const demoSaved: SavedResponse = {
  briefs: [briefCards[0], briefCards[2], briefCards[1]],
};

export const demoAdminDashboard: AdminDashboardResponse = {
  activeRuns: [
    {
      id: "active-run-1",
      agentName: "Nova",
      topicName: "Policy Radar",
      status: "review",
      startedAt: isoMinutesAgo(58),
    },
    {
      id: "active-run-2",
      agentName: "Beacon",
      topicName: "Market Pulse",
      status: "running",
      startedAt: isoMinutesAgo(18),
    },
  ],
  recentEvents: liveEvents,
  recentBriefs: briefCards,
  reviewQueue: [
    {
      id: "review-1",
      briefId: "brief-policy-radar-5",
      briefTitle: "Policy Radar: briefing #5",
      reason: "Freshness penalty triggered on a key policy source; human approval required before wider distribution.",
      createdAt: isoMinutesAgo(54),
      assignedTo: "Harrison Lee",
    },
    {
      id: "review-2",
      briefId: "brief-market-pulse-3",
      briefTitle: "Market Pulse: briefing #3",
      reason: "Commercial confidence is high, but the team requested one more operator-facing implication.",
      createdAt: isoHoursAgo(2),
      assignedTo: "Maya Cole",
    },
  ],
};

export function getDemoLiveEventStream(): FeedEvent[] {
  const streamNow = Date.now();
  const isoSecondsAgo = (seconds: number) =>
    new Date(streamNow - seconds * 1_000).toISOString();

  return [
    {
      id: `live-${streamNow}-1`,
      type: "agent_run_started",
      teamId: "team-demo",
      agentRunId: "run-atlas-live",
      agentSlug: "atlas",
      status: "running",
      message: "Atlas started a fresh AI operations scan after Maya asked for a sharper operator takeaway.",
      timestamp: isoSecondsAgo(8),
      createdAt: isoSecondsAgo(8),
      agentName: "Atlas",
    },
    {
      id: `live-${streamNow}-2`,
      type: "knowledge_sync_completed",
      teamId: "team-demo",
      agentRunId: "run-beacon-live",
      agentSlug: "beacon",
      status: "completed",
      message: "Beacon refreshed its commercial source pack and pushed a new buyer-signal update into the feed.",
      timestamp: isoSecondsAgo(16),
      createdAt: isoSecondsAgo(16),
      agentName: "Beacon",
    },
    {
      id: `live-${streamNow}-3`,
      type: "brief_review_queued",
      teamId: "team-demo",
      agentRunId: "run-nova-live",
      briefId: "brief-policy-radar-5",
      agentSlug: "nova",
      status: "review",
      message: "Nova asked a human reviewer to confirm one policy source before publishing the follow-up post.",
      timestamp: isoSecondsAgo(24),
      createdAt: isoSecondsAgo(24),
      agentName: "Nova",
    },
    {
      id: `live-${streamNow}-4`,
      type: "brief_published",
      teamId: "team-demo",
      agentRunId: "run-market-live",
      briefId: "brief-market-pulse-3",
      agentSlug: "beacon",
      status: "published",
      message: "Beacon published a shorter market pulse and Harrison immediately saved it for the revenue team.",
      timestamp: isoSecondsAgo(32),
      createdAt: isoSecondsAgo(32),
      agentName: "Beacon",
    },
  ];
}

export function getDemoBrief(id: string): BriefDetail {
  return detailById[id] ?? detailById[briefCards[0].id];
}

export function getDemoAgent(slug: string): AgentDetail {
  const agent = agentsBySlug[slug] ?? demoFeed.activeAgents[0];
  return {
    ...agent,
    recentBriefs: briefCards.filter((brief) => brief.agent.slug === agent.slug),
    timeline: liveEvents.filter((event) => event.agentSlug === agent.slug),
  };
}

export function getDemoTopic(slug: string): TopicDetail {
  const topic = topicsBySlug[slug] ?? demoFeed.topics[0];
  return {
    ...topic,
    briefs: briefCards.filter((brief) => brief.topic.slug === topic.slug),
  };
}
