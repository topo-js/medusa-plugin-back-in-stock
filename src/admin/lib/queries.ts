import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { sdk } from "./sdk";
import type {
  RestockSubscriptionListResponse,
  RestockSubscriptionsQuery,
} from "./types";

// Every query key starts with this, so one invalidation refreshes them all.
const RESTOCK_SUBSCRIPTIONS = "topojs-restock-subscriptions";

export const useRestockSubscriptions = (query: RestockSubscriptionsQuery) =>
  useQuery({
    queryKey: [RESTOCK_SUBSCRIPTIONS, "list", query],
    queryFn: () =>
      sdk.client.fetch<RestockSubscriptionListResponse>(
        "/admin/restock-subscriptions",
        { query: { ...query, q: query.q || undefined } },
      ),
    placeholderData: keepPreviousData,
  });

export const useDeleteRestockSubscription = () => {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/restock-subscriptions/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: [RESTOCK_SUBSCRIPTIONS] }),
  });
};
