import { z } from "@medusajs/framework/zod";
import {
  createFindParams,
  createSelectParams,
} from "@medusajs/medusa/api/utils/validators";

const ids = z.union([z.string(), z.array(z.string())]).optional();

export const GetAdminRestockSubscriptionSchema = createSelectParams();

export const GetAdminRestockSubscriptionsSchema = createFindParams({
  limit: 20,
  offset: 0,
  order: "-created_at",
}).extend({
  // Searches the email.
  q: z.string().optional(),
  id: ids,
  variant_id: ids,
  product_id: ids,
  sales_channel_id: ids,
  customer_id: ids,
  // pending: not emailed yet; notified: emailed.
  status: z.enum(["pending", "notified"]).optional(),
});

export type GetAdminRestockSubscriptionsSchemaType = z.infer<
  typeof GetAdminRestockSubscriptionsSchema
>;
