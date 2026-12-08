import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { deleteRestockSubscriptionsWorkflow } from "../../../../../../workflows/delete-restock-subscriptions";

// Unsubscribes the logged-in customer. Another customer's id answers 404.
export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "restock_subscription",
    fields: ["id"],
    filters: { id: req.params.id, customer_id: req.auth_context.actor_id },
  });

  if (!data[0]) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Restock subscription with id: ${req.params.id} was not found`,
    );
  }

  await deleteRestockSubscriptionsWorkflow(req.scope).run({
    input: { ids: [req.params.id] },
  });

  res.json({
    id: req.params.id,
    object: "restock_subscription",
    deleted: true,
  });
};
