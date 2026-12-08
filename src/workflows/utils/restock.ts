import type { CreateNotificationDTO } from "@medusajs/framework/types";
import type {
  RestockedSubscription,
  RestockSubscription,
  RestockVariant,
} from "../types";

// Emails are stored lowercase, so "Ana@x.com" and "ana@x.com" are one subscription.
export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

// A variant can be bought when it doesn't track stock, allows backorders, or
// has at least one unit available in the sales channel's stock locations.
// getVariantAvailability returns null for a variant with no inventory items.
export const isVariantInStock = (
  variant: Pick<RestockVariant, "manage_inventory" | "allow_backorder">,
  availability: number | null | undefined,
): boolean =>
  !variant.manage_inventory ||
  variant.allow_backorder ||
  (availability ?? 0) > 0;

// Variant ids per sales channel, for one getVariantAvailability call each.
export const variantIdsBySalesChannel = (
  subscriptions: Pick<RestockSubscription, "variant_id" | "sales_channel_id">[],
): Map<string, string[]> => {
  const map = new Map<string, Set<string>>();

  for (const { sales_channel_id, variant_id } of subscriptions) {
    const ids = map.get(sales_channel_id) ?? new Set<string>();
    ids.add(variant_id);
    map.set(sales_channel_id, ids);
  }

  return new Map([...map].map(([channel, ids]) => [channel, [...ids]]));
};

// Subscriptions grouped by locale (null for none), so product titles are
// read once per language.
export const groupByLocale = <T extends Pick<RestockSubscription, "locale">>(
  subscriptions: T[],
): Map<string | null, T[]> => {
  const map = new Map<string | null, T[]>();

  for (const subscription of subscriptions) {
    const key = subscription.locale || null;
    map.set(key, [...(map.get(key) ?? []), subscription]);
  }

  return map;
};

// One key per subscription and request: asking again after a notification
// changes updated_at, so the new request gets its own email, while two runs
// over the same request (the subscriber and the job) send only one.
export const restockIdempotencyKey = (
  subscription: Pick<RestockSubscription, "id" | "updated_at">,
): string =>
  `restock-${subscription.id}-${new Date(subscription.updated_at).getTime()}`;

// The Notification Module input of a restock email. `data` is what the
// template (Resend, SendGrid...) receives.
export const buildRestockNotification = (
  {
    restock_subscription: subscription,
    variant,
    availability,
  }: RestockedSubscription,
  options: { template: string; channel: string },
): CreateNotificationDTO => ({
  to: subscription.email,
  channel: options.channel,
  template: options.template,
  trigger_type: "restock_subscription.restocked",
  resource_id: subscription.id,
  resource_type: "restock_subscription",
  receiver_id: subscription.customer_id ?? null,
  idempotency_key: restockIdempotencyKey(subscription),
  data: {
    restock_subscription_id: subscription.id,
    email: subscription.email,
    customer_id: subscription.customer_id,
    locale: subscription.locale,
    sales_channel_id: subscription.sales_channel_id,
    availability,
    variant: {
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
    },
    product: variant.product
      ? {
          id: variant.product.id,
          title: variant.product.title,
          handle: variant.product.handle,
          thumbnail: variant.product.thumbnail,
        }
      : null,
  },
});
