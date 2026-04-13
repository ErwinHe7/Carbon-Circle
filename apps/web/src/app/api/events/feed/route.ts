import { getDemoLiveEventStream } from "@/lib/demo-data";
import { serverApiBaseUrl } from "@/lib/runtime-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function createDemoEventResponse() {
  const encoder = new TextEncoder();
  const events = getDemoLiveEventStream();
  let timer: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      send(events[0]);

      let index = 1;
      timer = setInterval(() => {
        if (index >= events.length) {
          if (timer) {
            clearInterval(timer);
          }
          controller.close();
          return;
        }

        send(events[index]);
        index += 1;
      }, 1600);
    },
    cancel() {
      if (timer) {
        clearInterval(timer);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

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
    return createDemoEventResponse();
  }

  if (!response.ok || !response.body) {
    return createDemoEventResponse();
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
