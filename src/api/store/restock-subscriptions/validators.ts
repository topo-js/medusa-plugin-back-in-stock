import type { AdditionalData } from "@medusajs/framework/types";
import { z } from "@medusajs/framework/zod";
import { WithAdditionalData } from "@medusajs/medusa/api/utils/validators";

export const CreateRestockSubscriptionSchema = z.object({
  variant_id: z.string().min(1),
  // Required for guests; a logged-in customer's own email is used when omitted.
  email: z.string().trim().email().max(320).optional(),
  // Required when the publishable key has more than one sales channel.
  sales_channel_id: z.string().min(1).optional(),
  // The email's language. Defaults to the request locale (?locale= or x-medusa-locale).
  locale: z.string().trim().min(2).max(35).optional(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
});

// Accept `additional_data`, like core's store routes. Projects validate it with
// `additionalDataValidator` in their middlewares and read it in the
// `restockSubscriptionCreated` workflow hook.
export const PostStoreCreateRestockSubscriptionSchema = WithAdditionalData(
  CreateRestockSubscriptionSchema,
);

export type PostStoreCreateRestockSubscriptionSchemaType = z.infer<
  typeof CreateRestockSubscriptionSchema
> &
  AdditionalData;
