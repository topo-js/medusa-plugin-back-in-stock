import {
  buildRestockNotification,
  groupByLocale,
  isVariantInStock,
  normalizeEmail,
  restockIdempotencyKey,
  variantIdsBySalesChannel,
} from "../restock";
import type { RestockSubscription, RestockVariant } from "../../types";

const subscription = (
  overrides: Partial<RestockSubscription> = {},
): RestockSubscription => ({
  id: "rsub_1",
  email: "ana@example.com",
  customer_id: null,
  variant_id: "variant_1",
  product_id: "prod_1",
  sales_channel_id: "sc_1",
  locale: null,
  notified_at: null,
  metadata: null,
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
  ...overrides,
});

const variant: RestockVariant = {
  id: "variant_1",
  title: "M",
  sku: "SHIRT-M",
  manage_inventory: true,
  allow_backorder: false,
  product: {
    id: "prod_1",
    title: "Shirt",
    handle: "shirt",
    thumbnail: "https://cdn.example.com/shirt.png",
  },
};

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Ana@Example.COM ")).toBe("ana@example.com");
  });
});

describe("isVariantInStock", () => {
  const tracked = { manage_inventory: true, allow_backorder: false };

  it("is in stock with available units", () => {
    expect(isVariantInStock(tracked, 3)).toBe(true);
  });

  it("is out of stock with none, or no inventory items", () => {
    expect(isVariantInStock(tracked, 0)).toBe(false);
    expect(isVariantInStock(tracked, null)).toBe(false);
    expect(isVariantInStock(tracked, undefined)).toBe(false);
  });

  it("is always in stock without inventory or with backorders", () => {
    expect(isVariantInStock({ ...tracked, manage_inventory: false }, 0)).toBe(true);
    expect(isVariantInStock({ ...tracked, allow_backorder: true }, 0)).toBe(true);
  });
});

describe("variantIdsBySalesChannel", () => {
  it("groups unique variant ids per channel", () => {
    const map = variantIdsBySalesChannel([
      { variant_id: "v1", sales_channel_id: "sc_1" },
      { variant_id: "v1", sales_channel_id: "sc_1" },
      { variant_id: "v2", sales_channel_id: "sc_1" },
      { variant_id: "v1", sales_channel_id: "sc_2" },
    ]);

    expect(Object.fromEntries(map)).toEqual({
      sc_1: ["v1", "v2"],
      sc_2: ["v1"],
    });
  });
});

describe("groupByLocale", () => {
  it("groups by locale, with null for none", () => {
    const map = groupByLocale([
      subscription({ id: "a", locale: "es-ES" }),
      subscription({ id: "b", locale: null }),
      subscription({ id: "c", locale: "es-ES" }),
      subscription({ id: "d", locale: "" }),
    ]);

    expect(map.get("es-ES")?.map(({ id }) => id)).toEqual(["a", "c"]);
    expect(map.get(null)?.map(({ id }) => id)).toEqual(["b", "d"]);
  });
});

describe("restockIdempotencyKey", () => {
  it("changes when the subscription is renewed", () => {
    const first = restockIdempotencyKey(subscription());
    const renewed = restockIdempotencyKey(
      subscription({ updated_at: "2026-12-05T10:00:00.000Z" }),
    );

    expect(first).toBe(`restock-rsub_1-${Date.parse("2026-12-01T10:00:00.000Z")}`);
    expect(renewed).not.toBe(first);
  });
});

describe("buildRestockNotification", () => {
  it("builds the notification with the template data", () => {
    const notification = buildRestockNotification(
      {
        restock_subscription: subscription({
          customer_id: "cus_1",
          locale: "es-ES",
        }),
        variant,
        availability: 4,
      },
      { template: "variant-restock", channel: "email" },
    );

    expect(notification).toEqual({
      to: "ana@example.com",
      channel: "email",
      template: "variant-restock",
      trigger_type: "restock_subscription.restocked",
      resource_id: "rsub_1",
      resource_type: "restock_subscription",
      receiver_id: "cus_1",
      idempotency_key: restockIdempotencyKey(subscription()),
      data: {
        restock_subscription_id: "rsub_1",
        email: "ana@example.com",
        customer_id: "cus_1",
        locale: "es-ES",
        sales_channel_id: "sc_1",
        availability: 4,
        variant: { id: "variant_1", title: "M", sku: "SHIRT-M" },
        product: {
          id: "prod_1",
          title: "Shirt",
          handle: "shirt",
          thumbnail: "https://cdn.example.com/shirt.png",
        },
      },
    });
  });
});
