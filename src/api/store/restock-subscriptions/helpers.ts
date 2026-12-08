import type { MedusaStoreRequest } from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";

// The sales channel to subscribe in: the one asked for, if the publishable key
// has it, or the key's only channel.
export const resolveSalesChannelId = (
  req: Pick<MedusaStoreRequest, "publishable_key_context">,
  requested?: string,
): string => {
  const channels = req.publishable_key_context?.sales_channel_ids ?? [];

  if (requested) {
    if (!channels.includes(requested)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Sales channel ${requested} is not associated with the publishable key`,
      );
    }

    return requested;
  }

  if (channels.length === 1) {
    return channels[0];
  }

  throw new MedusaError(
    MedusaError.Types.INVALID_DATA,
    channels.length
      ? "Pass sales_channel_id: the publishable key has more than one sales channel"
      : "Publishable key needs to have a sales channel configured",
  );
};

// What the store routes return: no customer id or metadata of other shoppers.
export const STORE_RESTOCK_SUBSCRIPTION_FIELDS = [
  "id",
  "email",
  "variant_id",
  "product_id",
  "sales_channel_id",
  "locale",
  "notified_at",
  "created_at",
  "updated_at",
];

export const toStoreRestockSubscription = (
  subscription: Record<string, unknown>,
) =>
  Object.fromEntries(
    STORE_RESTOCK_SUBSCRIPTION_FIELDS.map((field) => [
      field,
      subscription[field] ?? null,
    ]),
  );
