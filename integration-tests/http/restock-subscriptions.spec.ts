import path from "path";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import type { MedusaContainer } from "@medusajs/framework/types";
import {
  createProductsWorkflow,
  createStockLocationsWorkflow,
  updateInventoryLevelsWorkflow,
} from "@medusajs/medusa/core-flows";
// Import the workflow files directly: the workflows index would load the
// plugin's links a second time, which breaks the app's links.
import { createRestockSubscriptionWorkflow } from "@topo-js/medusa-plugin-back-in-stock/workflows/create-restock-subscription";
import { sendRestockNotificationsWorkflow } from "@topo-js/medusa-plugin-back-in-stock/workflows/send-restock-notifications";
import {
  createAdminHeaders,
  createCustomerHeaders,
  createStoreHeaders,
} from "../helpers/auth";

jest.setTimeout(120 * 1000);

type Headers = { headers: Record<string, string> };

// What a project's hook would receive, see the plugin README.
const hookCalls: { id: string; additional_data: unknown }[] = [];

createRestockSubscriptionWorkflow.hooks.restockSubscriptionCreated(
  ({ restock_subscription, additional_data }) => {
    hookCalls.push({ id: restock_subscription.id, additional_data });
  },
);

const waitFor = async <T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
): Promise<T> => {
  for (let attempt = 0; attempt < 50; attempt++) {
    const value = await read();
    if (done(value)) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  return read();
};

medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "../app"),
  env: {},
  testSuite: ({ api, getContainer }) => {
    describe("Restock subscriptions", () => {
      let admin: Headers;
      let store: Headers;
      let container: MedusaContainer;
      let salesChannelId: string;
      let locationId: string;
      let outOfStock: { id: string; inventoryItemId: string };
      let untracked: { id: string };

      beforeEach(async () => {
        container = getContainer();
        admin = await createAdminHeaders(container);
        store = await createStoreHeaders(container);

        const link = container.resolve(ContainerRegistrationKeys.LINK);
        const query = container.resolve(ContainerRegistrationKeys.QUERY);

        const channel = await container
          .resolve(Modules.SALES_CHANNEL)
          .createSalesChannels({ name: "Web" });
        salesChannelId = channel.id;

        const [key] = await container
          .resolve(Modules.API_KEY)
          .listApiKeys({ token: store.headers["x-publishable-api-key"] });

        const {
          result: [location],
        } = await createStockLocationsWorkflow(container).run({
          input: { locations: [{ name: "Warehouse" }] },
        });
        locationId = location.id;

        await link.create([
          {
            [Modules.API_KEY]: { publishable_key_id: key.id },
            [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
          },
          {
            [Modules.SALES_CHANNEL]: { sales_channel_id: channel.id },
            [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
          },
        ]);

        const {
          result: [product],
        } = await createProductsWorkflow(container).run({
          input: {
            products: [
              {
                title: "Shirt",
                handle: "shirt",
                status: "published",
                options: [{ title: "Size", values: ["M", "L"] }],
                sales_channels: [{ id: channel.id }],
                variants: [
                  {
                    title: "M",
                    sku: "SHIRT-M",
                    manage_inventory: true,
                    options: { Size: "M" },
                    prices: [{ amount: 10, currency_code: "eur" }],
                  },
                  {
                    title: "L",
                    manage_inventory: false,
                    options: { Size: "L" },
                    prices: [{ amount: 10, currency_code: "eur" }],
                  },
                ],
              },
            ],
          },
        });

        const { data: variants } = await query.graph({
          entity: "product_variant",
          fields: ["id", "title", "inventory_items.inventory_item_id"],
          filters: { product_id: product.id },
        });
        const m = variants.find((variant) => variant.title === "M")!;
        const l = variants.find((variant) => variant.title === "L")!;

        outOfStock = {
          id: m.id,
          inventoryItemId: m.inventory_items![0]!.inventory_item_id,
        };
        untracked = { id: l.id };

        await container.resolve(Modules.INVENTORY).createInventoryLevels([
          {
            inventory_item_id: outOfStock.inventoryItemId,
            location_id: location.id,
            stocked_quantity: 0,
          },
        ]);
      });

      const subscribe = (body: Record<string, unknown>) =>
        api.post("/store/restock-subscriptions", body, store);

      const listSubscriptions = async (params = "") =>
        (await api.get(`/admin/restock-subscriptions${params}`, admin)).data;

      it("subscribes a guest, once per email, variant and sales channel", async () => {
        const first = await subscribe({
          variant_id: outOfStock.id,
          email: "Ana@Example.com",
          locale: "es-ES",
          additional_data: { source: "pdp" },
        });

        expect(first.status).toBe(200);
        expect(first.data.restock_subscription).toMatchObject({
          id: expect.stringMatching(/^rsub_/),
          email: "ana@example.com",
          variant_id: outOfStock.id,
          sales_channel_id: salesChannelId,
          locale: "es-ES",
          notified_at: null,
        });
        expect(first.data.restock_subscription).not.toHaveProperty(
          "customer_id",
        );

        const again = await subscribe({
          variant_id: outOfStock.id,
          email: "ana@example.com",
        });

        expect(again.data.restock_subscription.id).toBe(
          first.data.restock_subscription.id,
        );
        expect(hookCalls).toContainEqual({
          id: first.data.restock_subscription.id,
          additional_data: { source: "pdp" },
        });

        const list = await listSubscriptions("?status=pending");
        expect(list.count).toBe(1);
        expect(list.restock_subscriptions[0]).toMatchObject({
          email: "ana@example.com",
          product_variant: { id: outOfStock.id, title: "M", sku: "SHIRT-M" },
          sales_channel: { id: salesChannelId, name: "Web" },
        });
      });

      it("rejects variants that can be bought and unknown variants", async () => {
        await expect(
          subscribe({ variant_id: untracked.id, email: "ana@example.com" }),
        ).rejects.toMatchObject({ response: { status: 400 } });

        await expect(
          subscribe({ variant_id: "variant_nope", email: "ana@example.com" }),
        ).rejects.toMatchObject({ response: { status: 404 } });

        await expect(
          subscribe({ variant_id: outOfStock.id }),
        ).rejects.toMatchObject({ response: { status: 400 } });
      });

      it("emails the subscribers once the variant is back in stock", async () => {
        const {
          data: { restock_subscription: subscription },
        } = await subscribe({
          variant_id: outOfStock.id,
          email: "ana@example.com",
        });

        // Nothing to send while it is out of stock.
        const { result: none } = await sendRestockNotificationsWorkflow(
          container,
        ).run({ input: {} });
        expect(none).toEqual([]);

        // The subscriber reacts to inventory-level.updated.
        await updateInventoryLevelsWorkflow(container).run({
          input: {
            updates: [
              {
                inventory_item_id: outOfStock.inventoryItemId,
                location_id: locationId,
                stocked_quantity: 5,
              },
            ],
          },
        });

        const notified = await waitFor(
          () => listSubscriptions("?status=notified"),
          (list) => list.count === 1,
        );
        expect(notified.restock_subscriptions[0].id).toBe(subscription.id);

        const notifications = await container
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ resource_id: subscription.id });

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toMatchObject({
          to: "ana@example.com",
          channel: "email",
          template: "variant-restock",
          data: {
            variant: { id: outOfStock.id, title: "M", sku: "SHIRT-M" },
            product: { title: "Shirt", handle: "shirt" },
          },
        });

        // A second run sends nothing more.
        const { result: again } = await sendRestockNotificationsWorkflow(
          container,
        ).run({ input: {} });
        expect(again).toEqual([]);
      });

      it("ties a customer's subscription to their account", async () => {
        const customer = await createCustomerHeaders(container, store);
        const other = await createCustomerHeaders(
          container,
          store,
          "other@test.com",
        );

        const created = await api.post(
          "/store/restock-subscriptions",
          { variant_id: outOfStock.id },
          customer,
        );
        const subscription = created.data.restock_subscription;
        expect(subscription.email).toBe("customer@test.com");

        const admin_view = await api.get(
          `/admin/restock-subscriptions/${subscription.id}`,
          admin,
        );
        expect(admin_view.data.restock_subscription.customer_id).toBe(
          customer.customerId,
        );

        const mine = await api.get(
          "/store/customers/me/restock-subscriptions?fields=%2Bproduct_variant.title",
          customer,
        );
        expect(mine.data.count).toBe(1);
        expect(mine.data.restock_subscriptions[0]).toMatchObject({
          id: subscription.id,
          product_variant: { title: "M" },
        });
        expect(
          (await api.get("/store/customers/me/restock-subscriptions", other))
            .data.count,
        ).toBe(0);

        await expect(
          api.delete(
            `/store/customers/me/restock-subscriptions/${subscription.id}`,
            other,
          ),
        ).rejects.toMatchObject({ response: { status: 404 } });

        const deleted = await api.delete(
          `/store/customers/me/restock-subscriptions/${subscription.id}`,
          customer,
        );
        expect(deleted.data.deleted).toBe(true);
      });

      it("lets the admin read and delete a subscription", async () => {
        const {
          data: { restock_subscription: subscription },
        } = await subscribe({
          variant_id: outOfStock.id,
          email: "ana@example.com",
        });

        const read = await api.get(
          `/admin/restock-subscriptions/${subscription.id}`,
          admin,
        );
        expect(read.data.restock_subscription.id).toBe(subscription.id);

        const search = await listSubscriptions("?q=ANA");
        expect(search.count).toBe(1);

        const deleted = await api.delete(
          `/admin/restock-subscriptions/${subscription.id}`,
          admin,
        );
        expect(deleted.data).toEqual({
          id: subscription.id,
          object: "restock_subscription",
          deleted: true,
        });
        expect((await listSubscriptions()).count).toBe(0);
      });
    });
  },
});
