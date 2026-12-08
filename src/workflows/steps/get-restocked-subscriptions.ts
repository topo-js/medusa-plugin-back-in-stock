import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  ContainerRegistrationKeys,
  getVariantAvailability,
  ProductStatus,
} from "@medusajs/framework/utils";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";
import type {
  RestockedSubscription,
  RestockSubscription,
  RestockVariant,
} from "../types";
import {
  groupByLocale,
  isVariantInStock,
  variantIdsBySalesChannel,
} from "../utils/restock";

export type GetRestockedSubscriptionsStepInput = {
  // Only these variants (from an inventory event). All pending ones when omitted.
  variant_ids?: string[];
  // Subscriptions handled per run; the scheduled job picks up the rest.
  limit?: number;
};

export const DEFAULT_RESTOCK_BATCH_SIZE = 1000;

export const getRestockedSubscriptionsStepId = "get-restocked-subscriptions";

// The pending subscriptions whose variant can be bought again in their sales
// channel, with the variant and product (in the subscription's locale) the
// email shows. Variants of unpublished products wait.
export const getRestockedSubscriptionsStep = createStep(
  getRestockedSubscriptionsStepId,
  async (input: GetRestockedSubscriptionsStepInput, { container }) => {
    if (input.variant_ids && !input.variant_ids.length) {
      return new StepResponse([] as RestockedSubscription[]);
    }

    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    const pending = (await service.listRestockSubscriptions(
      {
        notified_at: null,
        ...(input.variant_ids ? { variant_id: input.variant_ids } : {}),
      },
      {
        take: input.limit ?? DEFAULT_RESTOCK_BATCH_SIZE,
        order: { created_at: "ASC" },
      },
    )) as RestockSubscription[];

    if (!pending.length) {
      return new StepResponse([] as RestockedSubscription[]);
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    // Availability per sales channel.
    const availability = new Map<string, number | null>();
    for (const [salesChannelId, variantIds] of variantIdsBySalesChannel(
      pending,
    )) {
      const result = await getVariantAvailability(query, {
        variant_ids: variantIds,
        sales_channel_id: salesChannelId,
      });

      for (const variantId of variantIds) {
        availability.set(
          `${salesChannelId}:${variantId}`,
          result[variantId]?.availability ?? null,
        );
      }
    }

    const restocked: RestockedSubscription[] = [];

    for (const [locale, subscriptions] of groupByLocale(pending)) {
      const { data: variants } = await query.graph(
        {
          entity: "product_variant",
          fields: [
            "id",
            "title",
            "sku",
            "manage_inventory",
            "allow_backorder",
            "product.id",
            "product.title",
            "product.handle",
            "product.thumbnail",
            "product.status",
          ],
          filters: {
            id: [...new Set(subscriptions.map(({ variant_id }) => variant_id))],
          },
        },
        locale ? { locale } : undefined,
      );

      const variantsById = new Map(
        (variants as unknown as RestockVariant[]).map((variant) => [
          variant.id,
          variant,
        ]),
      );

      for (const subscription of subscriptions) {
        const variant = variantsById.get(subscription.variant_id);
        if (
          !variant?.product ||
          variant.product.status !== ProductStatus.PUBLISHED
        ) {
          continue;
        }

        const units =
          availability.get(
            `${subscription.sales_channel_id}:${subscription.variant_id}`,
          ) ?? null;

        if (isVariantInStock(variant, units)) {
          restocked.push({
            restock_subscription: subscription,
            variant,
            availability:
              variant.manage_inventory && !variant.allow_backorder
                ? units
                : null,
          });
        }
      }
    }

    return new StepResponse(restocked);
  },
);
