import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { deleteRestockSubscriptionsWorkflow } from "../../../../workflows/delete-restock-subscriptions";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "restock_subscription",
    fields: req.queryConfig.fields,
    filters: { id: req.params.id },
  });

  if (!data[0]) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Restock subscription with id: ${req.params.id} was not found`,
    );
  }

  res.json({ restock_subscription: data[0] });
};

export const DELETE = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  await deleteRestockSubscriptionsWorkflow(req.scope).run({
    input: { ids: [req.params.id] },
  });

  res.json({
    id: req.params.id,
    object: "restock_subscription",
    deleted: true,
  });
};
