import type {
  MedusaResponse,
  MedusaStoreRequest,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createRestockSubscriptionWorkflow } from "../../../workflows/create-restock-subscription";
import { resolveSalesChannelId, toStoreRestockSubscription } from "./helpers";
import type { PostStoreCreateRestockSubscriptionSchemaType } from "./validators";

// "Notify me when it's back in stock". Guests send their email; a logged-in
// customer's subscription is tied to their account. Subscribing twice renews
// the same subscription and answers the same, so the route can be retried and
// never tells whether an email had subscribed before.
export const POST = async (
  req: MedusaStoreRequest<PostStoreCreateRestockSubscriptionSchemaType>,
  res: MedusaResponse,
) => {
  const { additional_data, email, sales_channel_id, locale, ...body } =
    req.validatedBody;

  const customerId = req.auth_context?.actor_id || null;

  let customerEmail: string | undefined;
  if (customerId && !email) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data } = await query.graph({
      entity: "customer",
      fields: ["email"],
      filters: { id: customerId },
    });

    customerEmail = data[0]?.email ?? undefined;
  }

  const subscriptionEmail = email ?? customerEmail;
  if (!subscriptionEmail) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "email is required");
  }

  const { result } = await createRestockSubscriptionWorkflow(req.scope).run({
    input: {
      ...body,
      email: subscriptionEmail,
      sales_channel_id: resolveSalesChannelId(req, sales_channel_id),
      customer_id: customerId,
      locale: locale ?? req.locale ?? null,
      additional_data,
    },
  });

  res.json({
    restock_subscription: toStoreRestockSubscription(
      result as unknown as Record<string, unknown>,
    ),
  });
};
