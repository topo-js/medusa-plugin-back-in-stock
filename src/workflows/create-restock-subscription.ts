import {
  createHook,
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { AdditionalData } from "@medusajs/framework/types";
import { useQueryGraphStep } from "@medusajs/medusa/core-flows";
import { createRestockSubscriptionsStep } from "./steps/create-restock-subscriptions";
import { updateRestockSubscriptionsStep } from "./steps/update-restock-subscriptions";
import { validateRestockVariantStep } from "./steps/validate-restock-variant";
import type {
  CreateRestockSubscriptionInput,
  RestockSubscription,
} from "./types";
import { normalizeEmail } from "./utils/restock";

export type CreateRestockSubscriptionWorkflowInput =
  CreateRestockSubscriptionInput & AdditionalData;

export const createRestockSubscriptionWorkflowId =
  "create-restock-subscription";

// Subscribes an email to a variant's restock in a sales channel, as in
// Medusa's restock tutorial. Asking again is not an error: the existing
// subscription is renewed (pending again if it was already notified), so the
// store route answers the same whether the shopper subscribed before or not.
export const createRestockSubscriptionWorkflow = createWorkflow(
  createRestockSubscriptionWorkflowId,
  (input: CreateRestockSubscriptionWorkflowInput) => {
    const email = transform({ input }, ({ input }) =>
      normalizeEmail(input.email),
    );

    const { product_id } = validateRestockVariantStep({
      variant_id: input.variant_id,
      sales_channel_id: input.sales_channel_id,
    });

    const { data: existing } = useQueryGraphStep({
      entity: "restock_subscription",
      fields: ["id"],
      filters: {
        email,
        variant_id: input.variant_id,
        sales_channel_id: input.sales_channel_id,
      },
    }).config({ name: "get-existing-restock-subscription" });

    const existingId = transform(
      { existing },
      ({ existing }): string | null => existing[0]?.id ?? null,
    );

    const renewed = when(
      "renew-restock-subscription",
      { existingId },
      ({ existingId }) => !!existingId,
    ).then(() =>
      updateRestockSubscriptionsStep(
        transform({ existingId, input }, ({ existingId, input }) => [
          {
            id: existingId as string,
            notified_at: null,
            // Undefined leaves the stored value as it is.
            customer_id: input.customer_id ?? undefined,
            locale: input.locale ?? undefined,
            metadata: input.metadata ?? undefined,
          },
        ]),
      ),
    );

    const created = when(
      "create-restock-subscription",
      { existingId },
      ({ existingId }) => !existingId,
    ).then(() =>
      createRestockSubscriptionsStep(
        transform(
          { input, email, product_id },
          ({ input, email, product_id }) => [
            {
              email,
              variant_id: input.variant_id,
              sales_channel_id: input.sales_channel_id,
              product_id,
              customer_id: input.customer_id ?? null,
              locale: input.locale ?? null,
              metadata: input.metadata ?? null,
            },
          ],
        ),
      ),
    );

    const restockSubscription = transform(
      { renewed, created },
      ({ renewed, created }) =>
        (renewed ?? created)![0] as unknown as RestockSubscription,
    );

    const restockSubscriptionCreated = createHook(
      "restockSubscriptionCreated",
      {
        restock_subscription: restockSubscription,
        additional_data: input.additional_data,
      },
    );

    return new WorkflowResponse(restockSubscription, {
      hooks: [restockSubscriptionCreated],
    });
  },
);
