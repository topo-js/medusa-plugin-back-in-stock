import {
  createHook,
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { deleteRestockSubscriptionsStep } from "./steps/delete-restock-subscriptions";

export type DeleteRestockSubscriptionsWorkflowInput = { ids: string[] };

export const deleteRestockSubscriptionsWorkflowId =
  "delete-restock-subscriptions";

// Deletes subscriptions: from the admin, or a customer's own from the store.
export const deleteRestockSubscriptionsWorkflow = createWorkflow(
  deleteRestockSubscriptionsWorkflowId,
  (input: DeleteRestockSubscriptionsWorkflowInput) => {
    const ids = deleteRestockSubscriptionsStep(input.ids);

    const restockSubscriptionsDeleted = createHook(
      "restockSubscriptionsDeleted",
      { ids },
    );

    return new WorkflowResponse(ids, { hooks: [restockSubscriptionsDeleted] });
  },
);
