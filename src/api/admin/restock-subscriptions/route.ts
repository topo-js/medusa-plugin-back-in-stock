import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { restockSubscriptionFilters } from "./helpers";
import type { GetAdminRestockSubscriptionsSchemaType } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<
    unknown,
    GetAdminRestockSubscriptionsSchemaType
  >,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: restock_subscriptions, metadata } = await query.graph({
    entity: "restock_subscription",
    fields: req.queryConfig.fields,
    filters: restockSubscriptionFilters(req.filterableFields),
    pagination: req.queryConfig.pagination,
  });

  res.json({
    restock_subscriptions,
    count: metadata?.count ?? restock_subscriptions.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? restock_subscriptions.length,
  });
};
