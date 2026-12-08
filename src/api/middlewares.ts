import { defineMiddlewares } from "@medusajs/framework/http";
import { adminRestockSubscriptionRoutesMiddlewares } from "./admin/restock-subscriptions/middlewares";
import { storeCustomerRestockSubscriptionRoutesMiddlewares } from "./store/customers/me/restock-subscriptions/middlewares";
import { storeRestockSubscriptionRoutesMiddlewares } from "./store/restock-subscriptions/middlewares";

export default defineMiddlewares({
  routes: [
    ...adminRestockSubscriptionRoutesMiddlewares,
    ...storeRestockSubscriptionRoutesMiddlewares,
    ...storeCustomerRestockSubscriptionRoutesMiddlewares,
  ],
});
