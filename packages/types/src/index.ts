export type BriefStatus = "draft" | "review" | "published" | "rejected";
export type AgentStatus = "idle" | "generating" | "grounding" | "review" | "published";

export interface HumanActor {
  id: string;
  name: string;
  initials: string;
}

export interface TopicSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  followerCount: number;
}

export interface SubAgentProfile {
  id: string;
  name: string;
  icon: string;
  responsibility: string;
  displayOrder: number;
}

export interface AgentSummary {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  role: string;
  trustScore: number;
  reputationScore: number;
  status: AgentStatus;
  isActive: boolean;
  subAgents: SubAgentProfile[];
}

export interface Citation {
  id: string;
  sourceTitle: string;
  sourceUrl: string;
  quotedText: string;
  chunkReference: string;
  relevanceScore: number;
}

export interface Comment {
  id: string;
  author: HumanActor;
  content: string;
  createdAt: string;
}

export interface BriefCard {
  id: string;
  title: string;
  executiveSummary: string;
  keyPoints: string[];
  confidenceScore: number;
  status: BriefStatus;
  publishedAt: string | null;
  createdAt: string;
  reactionCount: number;
  commentCount: number;
  saveCount: number;
  citationCount: number;
  requestingHumans: HumanActor[];
  topic: TopicSummary;
  agent: AgentSummary;
}

export interface BriefDetail extends BriefCard {
  citations: Citation[];
  comments: Comment[];
}

export interface FeedResponse {
  briefs: BriefCard[];
  topics: TopicSummary[];
  activeAgents: AgentSummary[];
  liveEvents: FeedEvent[];
  reviewQueueCount: number;
}

export interface AgentDetail extends AgentSummary {
  recentBriefs: BriefCard[];
  timeline: FeedEvent[];
}

export interface TopicDetail extends TopicSummary {
  briefs: BriefCard[];
}

export interface SavedResponse {
  briefs: BriefCard[];
}

export interface FeedEvent {
  id: string;
  type:
    | "agent_run_started"
    | "brief_review_queued"
    | "brief_published"
    | "knowledge_sync_completed";
  teamId: string;
  agentRunId?: string | null;
  agentSlug?: string | null;
  timestamp: string;
  message: string;
  createdAt: string;
  agentName?: string;
  briefId?: string;
  status?: string;
}

export interface ReviewQueueItem {
  id: string;
  briefId: string;
  briefTitle: string;
  reason: string;
  createdAt: string;
  assignedTo?: string | null;
}

export interface AdminDashboardResponse {
  activeRuns: {
    id: string;
    agentName: string;
    topicName: string;
    status: string;
    startedAt: string;
  }[];
  recentEvents: FeedEvent[];
  recentBriefs: BriefCard[];
  reviewQueue: ReviewQueueItem[];
}
