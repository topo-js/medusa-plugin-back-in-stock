import { STORE_RESTOCK_SUBSCRIPTION_FIELDS } from "../../../restock-subscriptions/helpers";

// ?fields= can add the variant and product a storefront shows in the
// customer's account (exact names: Medusa matches allowed fields one by one).
export const storeRestockSubscriptionQueryConfig = {
  list: {
    defaults: STORE_RESTOCK_SUBSCRIPTION_FIELDS,
    allowed: [
      ...STORE_RESTOCK_SUBSCRIPTION_FIELDS,
      "product_variant.id",
      "product_variant.title",
      "product_variant.sku",
      "product_variant.thumbnail",
      "product_variant.product.id",
      "product_variant.product.title",
      "product_variant.product.handle",
      "product_variant.product.thumbnail",
    ],
    isList: true,
  },
};
