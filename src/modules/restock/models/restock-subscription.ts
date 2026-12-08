import { model } from "@medusajs/framework/utils";

// A shopper's request to be told when a variant is back in stock in a sales
// channel. One per email, variant and sales channel: asking again resets it.
// notified_at is set when the email goes out; the row stays for the admin's
// history until it is deleted.
// Table prefixed with "topojs_" so it never clashes with a project's own table;
// the entity stays "restock_subscription", as in Medusa's restock tutorial.
const RestockSubscription = model
  .define(
    { name: "restock_subscription", tableName: "topojs_restock_subscription" },
    {
      id: model.id({ prefix: "rsub" }).primaryKey(),
      // Stored lowercase, so the same shopper can't subscribe twice.
      email: model.text(),
      // Set when a logged-in customer subscribed.
      customer_id: model.text().nullable(),
      variant_id: model.text(),
      // The variant's product, to list and count requests per product.
      product_id: model.text(),
      sales_channel_id: model.text(),
      // The storefront locale (e.g. "es-ES"), for the email's language.
      locale: model.text().nullable(),
      notified_at: model.dateTime().nullable(),
      metadata: model.json().nullable(),
    },
  )
  .indexes([
    { on: ["variant_id", "sales_channel_id", "email"], unique: true },
    { on: ["product_id"] },
    { on: ["customer_id"] },
    { on: ["notified_at"] },
  ]);

export default RestockSubscription;
