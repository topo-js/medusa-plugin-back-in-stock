export const defaultAdminRestockSubscriptionFields = [
  "id",
  "email",
  "customer_id",
  "variant_id",
  "product_id",
  "sales_channel_id",
  "locale",
  "notified_at",
  "metadata",
  "created_at",
  "updated_at",
  "product_variant.id",
  "product_variant.title",
  "product_variant.sku",
  "product_variant.product.id",
  "product_variant.product.title",
  "product_variant.product.thumbnail",
  "sales_channel.id",
  "sales_channel.name",
];

export const adminRestockSubscriptionQueryConfig = {
  retrieve: { defaults: defaultAdminRestockSubscriptionFields, isList: false },
  list: { defaults: defaultAdminRestockSubscriptionFields, isList: true },
};
