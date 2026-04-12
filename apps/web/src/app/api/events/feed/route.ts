import { serverApiBaseUrl } from "@/lib/runtime-config";

export async function GET() {
  let response: Response;

  try {
    response = await fetch(`${serverApiBaseUrl}/events/feed`, {
      cache: "no-store",
      headers: {
        Accept: "text/event-stream",
      },
    });
  } catch {
    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
