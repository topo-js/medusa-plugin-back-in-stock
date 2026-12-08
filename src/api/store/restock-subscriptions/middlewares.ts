import {
  authenticate,
  type MiddlewareRoute,
  validateAndTransformBody,
} from "@medusajs/framework/http";
import { PostStoreCreateRestockSubscriptionSchema } from "./validators";

export const storeRestockSubscriptionRoutesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/restock-subscriptions",
    middlewares: [
      // Guests can subscribe; a logged-in customer is recognised.
      authenticate("customer", ["session", "bearer"], {
        allowUnauthenticated: true,
      }),
      validateAndTransformBody(PostStoreCreateRestockSubscriptionSchema),
    ],
  },
];
