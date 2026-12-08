"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";

import { advanceOrderStatus } from "@/actions/order.actions";
import type { ActionResult, OrderStatus } from "@/types";

export type KitchenOrderStatus = OrderStatus;

export interface KitchenOrderItem {
  id: string;
  nameSnapshot: string;
  unitPriceCents: number;
  quantity: number;
  note: string | null;
}

export interface KitchenOrder {
  id: string;
  ticketNumber: number;
  tableId: string;
  status: KitchenOrderStatus;
  note: string | null;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  statusChangedAt: string;
  table: {
    number: number;
    label: string | null;
  };
  items: KitchenOrderItem[];
}

interface KitchenOrdersResponse {
  orders: KitchenOrder[];
}

interface UseKitchenOrders {
  orders: KitchenOrder[];
  isLoading: boolean;
  isConnected: boolean;
  error: Error | undefined;
  moveOrderStatus: (
    orderId: string,
    newStatus: KitchenOrderStatus,
  ) => Promise<void>;
  refreshOrders: () => Promise<void>;
}

const fetcher = async (
  url: string,
): Promise<KitchenOrdersResponse> => {
  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch kitchen orders.");
  }

  return response.json() as Promise<KitchenOrdersResponse>;
};

const VALID_TRANSITIONS: Record<
  KitchenOrderStatus,
  KitchenOrderStatus | null
> = {
  RECEIVED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
  SERVED: null,
  CANCELLED: null,
};

export function useKitchenOrders(): UseKitchenOrders {
  const [isConnected, setIsConnected] = useState(false);

  const {
    data,
    error,
    isLoading,
    mutate,
  } = useSWR<KitchenOrdersResponse>(
    "/api/kitchen/orders",
    fetcher,
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000,
      keepPreviousData: true,
    },
  );

  useEffect(() => {
    const eventSource = new EventSource("/api/kitchen/stream");

    eventSource.onopen = () => {
      setIsConnected(true);
    };

    eventSource.onmessage = (event: MessageEvent<string>) => {
      try {
        const payload: unknown = JSON.parse(event.data);

        if (
          typeof payload !== "object" ||
          payload === null ||
          !("type" in payload)
        ) {
          return;
        }

        const eventType = payload.type;

        if (
          eventType === "CONNECTED" ||
          eventType === "PING"
        ) {
          return;
        }

        if (
          eventType === "ORDER_CREATED" ||
          eventType === "ORDER_UPDATED" ||
          eventType === "ORDER_CANCELLED"
        ) {
          void mutate();
        }
      } catch (eventError: unknown) {
        console.error("Invalid kitchen SSE event:", eventError);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
      // EventSource automatically reconnects.
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [mutate]);

  const refreshOrders = useCallback(async (): Promise<void> => {
    await mutate();
  }, [mutate]);

  const moveOrderStatus = useCallback(
    async (
      orderId: string,
      newStatus: KitchenOrderStatus,
    ): Promise<void> => {
      const currentOrder = data?.orders.find(
        (order) => order.id === orderId,
      );

      if (!currentOrder) {
        toast.error("Order not found.");
        return;
      }

      const expectedStatus = VALID_TRANSITIONS[currentOrder.status];

      if (expectedStatus !== newStatus) {
        toast.error("Invalid order status transition.");
        return;
      }

      try {
        const result: ActionResult<unknown> =
          await advanceOrderStatus(orderId, newStatus);

        if (!result.ok) {
          toast.error(result.error);
          return;
        }

        await mutate();

        toast.success(
          newStatus === "SERVED"
            ? `Ticket #${currentOrder.ticketNumber} served`
            : `Ticket #${currentOrder.ticketNumber} moved to ${newStatus.toLowerCase()}`,
        );
      } catch (actionError: unknown) {
        console.error("Order status update failed:", actionError);

        toast.error("Could not update order status.");
      }
    },
    [data?.orders, mutate],
  );

  return {
    orders: data?.orders ?? [],
    isLoading,
    isConnected,
    error,
    moveOrderStatus,
    refreshOrders,
  };
}
