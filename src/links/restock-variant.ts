import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";
import RestockModule from "../modules/restock";

// Read-only link, as in Medusa's restock tutorial: no table, Query resolves
// restock_subscription.product_variant from variant_id.
export default defineLink(
  {
    linkable: RestockModule.linkable.restockSubscription,
    field: "variant_id",
  },
  ProductModule.linkable.productVariant,
  { readOnly: true },
);
