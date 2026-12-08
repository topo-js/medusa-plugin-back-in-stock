import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";

export const deleteRestockSubscriptionsStepId = "delete-restock-subscriptions";

// Soft delete, so compensation can restore them. The unique index ignores
// deleted rows: the shopper can subscribe again.
export const deleteRestockSubscriptionsStep = createStep(
  deleteRestockSubscriptionsStepId,
  async (ids: string[], { container }) => {
    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    await service.softDeleteRestockSubscriptions(ids);

    return new StepResponse(ids, ids);
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service = container.resolve<RestockModuleService>(RESTOCK_MODULE);
    await service.restoreRestockSubscriptions(ids);
  },
);
