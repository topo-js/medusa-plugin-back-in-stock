import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { GetStoreCustomerRestockSubscriptionsSchemaType } from "./validators";

// The logged-in customer's restock subscriptions, for their account page.
export const GET = async (
  req: AuthenticatedMedusaRequest<
    unknown,
    GetStoreCustomerRestockSubscriptionsSchemaType
  >,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: restock_subscriptions, metadata } = await query.graph(
    {
      entity: "restock_subscription",
      fields: req.queryConfig.fields,
      filters: {
        ...req.filterableFields,
        customer_id: req.auth_context.actor_id,
      },
      pagination: req.queryConfig.pagination,
    },
    { locale: req.locale },
  );

  res.json({
    restock_subscriptions,
    count: metadata?.count ?? restock_subscriptions.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? restock_subscriptions.length,
  });
};
