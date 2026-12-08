import {
  createHook,
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  getRestockedSubscriptionsStep,
  type GetRestockedSubscriptionsStepInput,
} from "./steps/get-restocked-subscriptions";
import { sendRestockNotificationsStep } from "./steps/send-restock-notifications";
import { updateRestockSubscriptionsStep } from "./steps/update-restock-subscriptions";

export type SendRestockNotificationsWorkflowInput =
  GetRestockedSubscriptionsStepInput;

export const sendRestockNotificationsWorkflowId = "send-restock-notifications";

// Emails every pending subscription whose variant is back in stock and marks
// it notified. Run by the plugin's subscriber for the variants an inventory
// change touches, and by its scheduled job for all of them.
export const sendRestockNotificationsWorkflow = createWorkflow(
  sendRestockNotificationsWorkflowId,
  (input: SendRestockNotificationsWorkflowInput) => {
    const restocked = getRestockedSubscriptionsStep(input);

    const notified = when(
      "has-restocked-subscriptions",
      { restocked },
      ({ restocked }) => restocked.length > 0,
    ).then(() => {
      sendRestockNotificationsStep(restocked);

      return updateRestockSubscriptionsStep(
        transform({ restocked }, ({ restocked }) => {
          const now = new Date();

          return restocked.map(({ restock_subscription }) => ({
            id: restock_subscription.id,
            notified_at: now,
          }));
        }),
      ).config({ name: "mark-restock-subscriptions-notified" });
    });

    const result = transform(
      { restocked, notified },
      ({ restocked, notified }) => (notified ? restocked : []),
    );

    const restockNotificationsSent = createHook("restockNotificationsSent", {
      restocked: result,
    });

    return new WorkflowResponse(result, { hooks: [restockNotificationsSent] });
  },
);
