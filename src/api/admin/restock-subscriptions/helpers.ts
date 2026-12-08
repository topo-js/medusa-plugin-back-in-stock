import type { GetAdminRestockSubscriptionsSchemaType } from "./validators";

type Filters = Omit<
  GetAdminRestockSubscriptionsSchemaType,
  "limit" | "offset" | "order" | "fields" | "with_deleted"
>;

// Turns ?q= and ?status= into filters on the model's fields.
export const restockSubscriptionFilters = ({
  q,
  status,
  ...filters
}: Filters): Record<string, unknown> => ({
  ...filters,
  ...(q ? { email: { $ilike: `%${q.trim().toLowerCase()}%` } } : {}),
  ...(status === "pending" ? { notified_at: null } : {}),
  ...(status === "notified" ? { notified_at: { $ne: null } } : {}),
});
