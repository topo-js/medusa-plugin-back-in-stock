import {
  type MiddlewareRoute,
  validateAndTransformQuery,
} from "@medusajs/framework/http";
import { adminRestockSubscriptionQueryConfig } from "./query-config";
import {
  GetAdminRestockSubscriptionSchema,
  GetAdminRestockSubscriptionsSchema,
} from "./validators";

export const adminRestockSubscriptionRoutesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/admin/restock-subscriptions",
    middlewares: [
      validateAndTransformQuery(
        GetAdminRestockSubscriptionsSchema,
        adminRestockSubscriptionQueryConfig.list,
      ),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/restock-subscriptions/:id",
    middlewares: [
      validateAndTransformQuery(
        GetAdminRestockSubscriptionSchema,
        adminRestockSubscriptionQueryConfig.retrieve,
      ),
    ],
  },
];
