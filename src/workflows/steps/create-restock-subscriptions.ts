import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";
import type { CreateRestockSubscriptionInput } from "../types";

export const createRestockSubscriptionsStepId = "create-restock-subscriptions";

export const createRestockSubscriptionsStep = createStep(
  createRestockSubscriptionsStepId,
  async (
    input: (CreateRestockSubscriptionInput & { product_id: string })[],
    { container },
  ) => {
    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    const subscriptions = await service.createRestockSubscriptions(input);

    return new StepResponse(
      subscriptions,
      subscriptions.map(({ id }) => id),
    );
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    await service.deleteRestockSubscriptions(ids);
  },
);
