import { z } from "@medusajs/framework/zod";
import { createFindParams } from "@medusajs/medusa/api/utils/validators";

export const GetStoreCustomerRestockSubscriptionsSchema = createFindParams({
  limit: 50,
  offset: 0,
  order: "-created_at",
}).extend({
  variant_id: z.union([z.string(), z.array(z.string())]).optional(),
  product_id: z.union([z.string(), z.array(z.string())]).optional(),
});

export type GetStoreCustomerRestockSubscriptionsSchemaType = z.infer<
  typeof GetStoreCustomerRestockSubscriptionsSchema
>;
