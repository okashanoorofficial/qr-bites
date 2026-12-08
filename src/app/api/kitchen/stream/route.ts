import { realtime, type KitchenOrderEvent } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

const HEARTBEAT_INTERVAL_MS = 25_000;

const encoder = new TextEncoder();

function encodeSSE(
  data: KitchenOrderEvent | { type: "CONNECTED" | "PING" },
): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(data)}\n\n`);
}

export async function GET(request: Request): Promise<Response> {
  let cleanup = (): void => undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const safeEnqueue = (data: Uint8Array): void => {
        if (closed) return;

        try {
          controller.enqueue(data);
        } catch {
          closed = true;
          cleanup();
        }
      };

      const handleOrderUpdate = (
        event: KitchenOrderEvent,
      ): void => {
        safeEnqueue(encodeSSE(event));
      };

      const heartbeat = setInterval(() => {
        safeEnqueue(encodeSSE({ type: "PING" }));
      }, HEARTBEAT_INTERVAL_MS);

      const close = (): void => {
        if (closed) return;

        closed = true;
        clearInterval(heartbeat);
        realtime.off("order:update", handleOrderUpdate);

        try {
          controller.close();
        } catch {
          // Stream is already closed.
        }
      };

      cleanup = close;

      realtime.on("order:update", handleOrderUpdate);

      safeEnqueue(encodeSSE({ type: "CONNECTED" }));

      if (request.signal.aborted) {
        close();
        return;
      }

      request.signal.addEventListener("abort", close, {
        once: true,
      });
    },

    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
