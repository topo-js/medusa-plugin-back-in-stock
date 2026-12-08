// A restock subscription as the workflows and routes handle it.
export type RestockSubscription = {
  id: string;
  email: string;
  customer_id: string | null;
  variant_id: string;
  product_id: string;
  sales_channel_id: string;
  locale: string | null;
  notified_at: Date | string | null;
  metadata: Record<string, unknown> | null;
  created_at: Date | string;
  updated_at: Date | string;
};

export type CreateRestockSubscriptionInput = {
  email: string;
  variant_id: string;
  sales_channel_id: string;
  customer_id?: string | null;
  locale?: string | null;
  metadata?: Record<string, unknown> | null;
};

// The variant and product data a restock email needs.
export type RestockVariant = {
  id: string;
  title: string | null;
  sku: string | null;
  manage_inventory: boolean;
  allow_backorder: boolean;
  product: {
    id: string;
    title: string;
    handle: string;
    thumbnail: string | null;
    status?: string;
  } | null;
};

// A pending subscription whose variant can be bought again.
export type RestockedSubscription = {
  restock_subscription: RestockSubscription;
  variant: RestockVariant;
  // null when the variant doesn't manage inventory or allows backorders.
  availability: number | null;
};
