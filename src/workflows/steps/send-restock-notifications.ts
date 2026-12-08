import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { Modules } from "@medusajs/framework/utils";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";
import type { RestockedSubscription } from "../types";
import { buildRestockNotification } from "../utils/restock";

export const sendRestockNotificationsStepId = "send-restock-notifications";

// Sends one notification per subscription through the Notification Module
// (Resend, SendGrid or any provider of the channel). Each carries an
// idempotency key, so a retry doesn't send it twice. Emails can't be unsent:
// no compensation.
export const sendRestockNotificationsStep = createStep(
  sendRestockNotificationsStepId,
  async (restocked: RestockedSubscription[], { container }) => {
    if (!restocked.length) {
      return new StepResponse([]);
    }

    const options = await container
      .resolve<RestockModuleService>(RESTOCK_MODULE)
      .getOptions();

    const notificationModule = container.resolve(Modules.NOTIFICATION);

    const notifications = await notificationModule.createNotifications(
      restocked.map((item) => buildRestockNotification(item, options)),
    );

    return new StepResponse(notifications);
  },
);
