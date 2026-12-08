export type RestockSubscriptionStatus = "pending" | "notified";

export type RestockSubscription = {
  id: string;
  email: string;
  customer_id: string | null;
  variant_id: string;
  product_id: string;
  sales_channel_id: string;
  locale: string | null;
  notified_at: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  product_variant?: {
    id: string;
    title: string | null;
    sku: string | null;
    product?: { id: string; title: string; thumbnail: string | null } | null;
  } | null;
  sales_channel?: { id: string; name: string } | null;
};

export type RestockSubscriptionListResponse = {
  restock_subscriptions: RestockSubscription[];
  count: number;
  offset: number;
  limit: number;
};

export type RestockSubscriptionsQuery = {
  q?: string;
  status?: RestockSubscriptionStatus;
  product_id?: string;
  variant_id?: string | string[];
  limit: number;
  offset: number;
  // "created_at" or "-created_at" (descending).
  order?: string;
  fields?: string;
};
