import { EventEmitter } from "node:events";

export type KitchenOrderEventType =
  | "ORDER_CREATED"
  | "ORDER_UPDATED"
  | "ORDER_CANCELLED";

export interface KitchenOrderEvent {
  type: KitchenOrderEventType;
  orderId: string;
  timestamp: string;
}

interface RealtimeEvents {
  "order:update": [event: KitchenOrderEvent];
}

class TypedEventEmitter extends EventEmitter {
  emit<K extends keyof RealtimeEvents>(
    event: K,
    ...args: RealtimeEvents[K]
  ): boolean {
    return super.emit(event, ...args);
  }

  on<K extends keyof RealtimeEvents>(
    event: K,
    listener: (...args: RealtimeEvents[K]) => void,
  ): this {
    return super.on(event, listener);
  }

  off<K extends keyof RealtimeEvents>(
    event: K,
    listener: (...args: RealtimeEvents[K]) => void,
  ): this {
    return super.off(event, listener);
  }
}

const globalForRealtime = globalThis as typeof globalThis & {
  kitchenEmitter?: TypedEventEmitter;
};

/**
 * In-process pub/sub for kitchen updates. One Node process = one emitter
 * (cached on `globalThis` so dev hot-reloads don't strand listeners).
 * The SSE route subscribes; server actions publish after the DB commit.
 */
export const realtime =
  globalForRealtime.kitchenEmitter ??
  (globalForRealtime.kitchenEmitter = new TypedEventEmitter());

export function broadcastOrderUpdate(
  type: KitchenOrderEventType,
  orderId: string,
): void {
  realtime.emit("order:update", {
    type,
    orderId,
    timestamp: new Date().toISOString(),
  });
}
