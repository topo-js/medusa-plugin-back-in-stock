import {
  authenticate,
  type MiddlewareRoute,
  validateAndTransformQuery,
} from "@medusajs/framework/http";
import { storeRestockSubscriptionQueryConfig } from "./query-config";
import { GetStoreCustomerRestockSubscriptionsSchema } from "./validators";

export const storeCustomerRestockSubscriptionRoutesMiddlewares: MiddlewareRoute[] =
  [
    {
      matcher: "/store/customers/me/restock-subscriptions*",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      method: ["GET"],
      matcher: "/store/customers/me/restock-subscriptions",
      middlewares: [
        validateAndTransformQuery(
          GetStoreCustomerRestockSubscriptionsSchema,
          storeRestockSubscriptionQueryConfig.list,
        ),
      ],
    },
  ];
