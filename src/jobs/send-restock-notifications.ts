import type { MedusaContainer } from "@medusajs/framework/types";
import { sendRestockNotificationsWorkflow } from "../workflows/send-restock-notifications";

// Checks every pending subscription, as in Medusa's restock tutorial. The
// subscriber already sends most emails right after a stock change; this
// catches the rest (a location linked to a sales channel, a product
// published again, a failed send) and works through big backlogs in batches.
export default async function sendRestockNotificationsJob(
  container: MedusaContainer,
) {
  await sendRestockNotificationsWorkflow(container).run({ input: {} });
}

export const config = {
  name: "back-in-stock-send-restock-notifications",
  schedule: "0 * * * *",
};
