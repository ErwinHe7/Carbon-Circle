"use server";

import { revalidatePath } from "next/cache";
import { postApi } from "@/lib/api";

export async function saveBriefAction(briefId: string) {
  await postApi("/save", { brief_id: briefId });
  revalidatePath("/feed");
  revalidatePath("/saved");
}

export async function addReactionAction(briefId: string, reactionType = "support") {
  await postApi("/feedback", {
    brief_id: briefId,
    feedback_type: reactionType,
  });
  revalidatePath("/feed");
  revalidatePath(`/briefs/${briefId}`);
}

export async function addCommentAction(formData: FormData) {
  const briefId = String(formData.get("briefId"));
  const content = String(formData.get("content"));
  await postApi("/comments", {
    brief_id: briefId,
    content,
  });
  revalidatePath(`/briefs/${briefId}`);
}

export async function requestFollowUpAction(briefId: string) {
  await postApi("/feedback", {
    brief_id: briefId,
    feedback_type: "follow_up",
  });
  revalidatePath(`/briefs/${briefId}`);
}

export async function triggerAgentRunAction(agentId: string, topicId: string) {
  await postApi("/admin/agents/run", { agent_id: agentId, topic_id: topicId });
  revalidatePath("/admin");
}

export async function triggerKnowledgeSyncAction(agentId: string) {
  await postApi("/admin/knowledge/sync", { agent_id: agentId });
  revalidatePath("/admin");
}
