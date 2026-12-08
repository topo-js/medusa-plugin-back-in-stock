import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import {
  getRestockEventVariantIds,
  RESTOCK_EVENTS,
} from "../utils/restock-events";
import { sendRestockNotificationsWorkflow } from "../workflows/send-restock-notifications";

// Emails the shoppers waiting for a variant as soon as a stock change puts it
// back in stock. The scheduled job (src/jobs/send-restock-notifications.ts)
// catches what no event reports, such as a stock location added to a sales
// channel.
export default async function restockNotificationHandler({
  event: { name, data },
  container,
}: SubscriberArgs<unknown>) {
  const variantIds = await getRestockEventVariantIds(container, name, data);
  if (!variantIds.length) {
    return;
  }

  await sendRestockNotificationsWorkflow(container).run({
    input: { variant_ids: variantIds },
  });
}

export const config: SubscriberConfig = {
  event: RESTOCK_EVENTS,
  // Explicit id: Medusa otherwise infers it from the function name, which could
  // collide with a project's own subscriber.
  context: { subscriberId: "back-in-stock-restock-notification" },
};
