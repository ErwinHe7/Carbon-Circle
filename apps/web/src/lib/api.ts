import {
  type AdminDashboardResponse,
  type AgentDetail,
  type BriefDetail,
  type FeedResponse,
  type SavedResponse,
  type TopicDetail,
} from "@agent-human/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { createGuestBridgeToken, createSessionBridgeToken } from "@/lib/bridge";
import { serverApiBaseUrl } from "@/lib/runtime-config";

async function ensureActorProvisioned(bridgeToken: string) {
  try {
    await fetch(`${serverApiBaseUrl}/auth/sync`, {
      method: "POST",
      headers: {
        "x-internal-session": bridgeToken,
      },
      cache: "no-store",
    });
  } catch {
    // Public demo pages should still load their fallback content if the API is down.
  }
}

async function getHeaders() {
  const headers: Record<string, string> = {};
  const session = await getServerSession(authOptions);
  const bridgeToken = session?.user?.email
    ? await createSessionBridgeToken(session)
    : await createGuestBridgeToken();

  await ensureActorProvisioned(bridgeToken);
  headers["x-internal-session"] = bridgeToken;
  return headers;
}

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${serverApiBaseUrl}${path}`, {
    cache: "no-store",
    headers: await getHeaders(),
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${path}`);
  }

  return response.json();
}

export async function postApi<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${serverApiBaseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await getHeaders()),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${path}`);
  }

  return response.json();
}

export const getFeed = () => apiGet<FeedResponse>("/feed");
export const getBrief = (id: string) => apiGet<BriefDetail>(`/briefs/${id}`);
export const getAgent = (slug: string) => apiGet<AgentDetail>(`/agents/${slug}`);
export const getTopic = (slug: string) => apiGet<TopicDetail>(`/topics/${slug}`);
export const getSaved = () => apiGet<SavedResponse>("/saved");
export const getAdminDashboard = () => apiGet<AdminDashboardResponse>("/admin/dashboard");
