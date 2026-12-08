import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";

export type UpdateRestockSubscriptionInput = {
  id: string;
  customer_id?: string | null;
  locale?: string | null;
  notified_at?: Date | null;
  metadata?: Record<string, unknown> | null;
};

export const updateRestockSubscriptionsStepId = "update-restock-subscriptions";

// Compensation writes the previous values back.
export const updateRestockSubscriptionsStep = createStep(
  updateRestockSubscriptionsStepId,
  async (input: UpdateRestockSubscriptionInput[], { container }) => {
    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    const previous = await service.listRestockSubscriptions({
      id: input.map(({ id }) => id),
    });

    const subscriptions = await service.updateRestockSubscriptions(input);

    return new StepResponse(
      subscriptions,
      previous.map(({ id, customer_id, locale, notified_at, metadata }) => ({
        id,
        customer_id,
        locale,
        notified_at,
        metadata,
      })),
    );
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return;
    }

    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    await service.updateRestockSubscriptions(previous);
  },
);
