# @topo-js/medusa-plugin-back-in-stock

"Notify me when it's back in stock" for [Medusa](https://medusajs.com) 2.23+. Shoppers ask to be emailed when a variant is out of stock, and the plugin emails them through the [Notification Module](https://docs.medusajs.com/resources/infrastructure-modules/notification) (Resend, SendGrid or any provider) as soon as they can buy it again. Based on Medusa's [restock notification tutorial](https://docs.medusajs.com/resources/recipes/commerce-automation/restock-notification).

- Guests subscribe with their email; logged-in customers with their account, and can list and cancel their requests.
- One subscription per email, variant and sales channel: asking twice is not an error and never reveals whether an email had subscribed.
- The email goes out right after the stock change (a subscriber on inventory and variant events), and an hourly job catches anything no event reports.
- Each subscription stores the shopper's locale, so the email and the product title can be in their language.
- Admin: a "Restock requests" page under Products, and a widget on the product page with the shoppers waiting for each variant.
- Workflows with hooks and `additional_data`, to extend it without forking.

## Install

```bash
npm install @topo-js/medusa-plugin-back-in-stock
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  // ...
  plugins: [
    {
      resolve: "@topo-js/medusa-plugin-back-in-stock",
      options: {
        // all optional
        template: "variant-restock",
        channel: "email",
        allowInStock: false,
      },
    },
  ],
});
```

```bash
npx medusa db:migrate
```

The app needs a Notification Module provider for the channel, for example [`@topo-js/medusa-plugin-resend`](https://github.com/topo-js/medusa-plugin-resend) for `email`. Without one, the sends fail and the subscriptions stay pending until a provider is set up.

## Options

| Option         | Default             | What                                                                                                                     |
| -------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `template`     | `"variant-restock"` | The notification `template` of the restock email.                                                                        |
| `channel`      | `"email"`           | The notification channel.                                                                                                |
| `allowInStock` | `false`             | Accept subscriptions to variants that can be bought now. By default the store route answers 400: the shopper can buy it. |

## Data model

`restock_subscription` (table `topojs_restock_subscription`, ids `rsub_...`):

| Field              | What                                                                        |
| ------------------ | --------------------------------------------------------------------------- |
| `email`            | lowercase; unique per `variant_id` and `sales_channel_id`                   |
| `customer_id`      | set when a logged-in customer subscribed                                    |
| `variant_id`       | the variant; `product_variant` through a read-only link                     |
| `product_id`       | the variant's product, to list and count requests per product               |
| `sales_channel_id` | where the shopper wants to buy it; `sales_channel` through a read-only link |
| `locale`           | the storefront locale (`es-ES`), for the email's language                   |
| `notified_at`      | when the email went out; `null` while pending                               |
| `metadata`         | free JSON                                                                   |

A variant is back in stock when it doesn't manage inventory, allows backorders, or has at least one unit available in the stock locations of the subscription's sales channel (Medusa's `getVariantAvailability`). Variants of unpublished products wait until the product is published.

Notified subscriptions stay as history. When the shopper subscribes again after the email, the same subscription becomes pending again.

## API

### Store

| Route                                                  | What                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `POST /store/restock-subscriptions`                    | Subscribe. Body: `variant_id`, `email` (guests), `sales_channel_id`, `locale`, `metadata`, `additional_data`. |
| `GET /store/customers/me/restock-subscriptions`        | The customer's subscriptions. `?fields=+product_variant.title,+product_variant.product.handle`...             |
| `DELETE /store/customers/me/restock-subscriptions/:id` | Cancel one of the customer's subscriptions.                                                                   |

`POST /store/restock-subscriptions`:

- `email` is required for guests. For a logged-in customer it defaults to their email.
- `sales_channel_id` defaults to the publishable key's only sales channel; with several, send it.
- `locale` defaults to the request locale (`?locale=` or the `x-medusa-locale` header, else the store's default).
- Answers `200` with `{ restock_subscription }` (no `customer_id` or `metadata`), `400` when the variant can be bought now, `404` when the variant isn't sold in the sales channel.

```ts
// storefront, with the Medusa JS SDK
await sdk.client.fetch("/store/restock-subscriptions", {
  method: "POST",
  body: { variant_id: variant.id, email },
});
```

The route is public, like the cart routes: put a rate limit in front of it (reverse proxy, CDN or a middleware) to stop someone signing up many addresses.

### Admin

| Route                                     | What                                                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/restock-subscriptions`        | List. Filters: `q` (email), `status` (`pending` or `notified`), `variant_id`, `product_id`, `sales_channel_id`, `customer_id`; `fields`, `order`. |
| `GET /admin/restock-subscriptions/:id`    | One subscription, with `product_variant` and `sales_channel`.                                                                                     |
| `DELETE /admin/restock-subscriptions/:id` | Delete a subscription.                                                                                                                            |

## The email

Each notification has `to` (the email), `channel`, `template`, `resource_type: "restock_subscription"`, `resource_id`, `receiver_id` (the customer, if any), an `idempotency_key` (so the subscriber and the job never send it twice) and this `data`:

```ts
{
  restock_subscription_id: "rsub_...",
  email: "ana@example.com",
  customer_id: "cus_..." | null,
  locale: "es-ES" | null,
  sales_channel_id: "sc_...",
  availability: 4 | null, // units available, null when stock isn't tracked
  variant: { id, title, sku },
  product: { id, title, handle, thumbnail }, // title in the subscription's locale
}
```

With the Resend plugin, a React Email template:

```tsx
// src/emails/variant-restock.tsx
type VariantRestockProps = {
  locale: string | null;
  product: { title: string; handle: string; thumbnail: string | null };
  variant: { title: string | null };
};

export const VariantRestock = ({
  locale,
  product,
  variant,
}: VariantRestockProps) => (
  <Html lang={locale?.slice(0, 2) ?? "en"}>
    <Text>
      {product.title} ({variant.title}) is back in stock.
    </Text>
    <Button href={`https://shop.example.com/products/${product.handle}`}>
      Buy now
    </Button>
  </Html>
);

// src/emails/templates.ts
export const templates = {
  "variant-restock": {
    component: VariantRestock,
    subject: (data: VariantRestockProps) =>
      `${data.product.title} is back in stock`,
  },
};
```

## Admin

- **Products > Restock requests**: every request, with search by email, a status filter (waiting or emailed), sorting and delete. Clicking a row opens the product.
- **Product page**: a "Restock requests" card in the sidebar with the shoppers waiting for each variant, and a link to the page filtered by the product.

Labels in English and Spanish.

## Workflows

Import them from `@topo-js/medusa-plugin-back-in-stock/workflows`.

| Workflow                             | Input                                                                                                 | Hook                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `createRestockSubscriptionWorkflow`  | `email`, `variant_id`, `sales_channel_id`, `customer_id?`, `locale?`, `metadata?`, `additional_data?` | `restockSubscriptionCreated` (`restock_subscription`, `additional_data`)      |
| `deleteRestockSubscriptionsWorkflow` | `ids`                                                                                                 | `restockSubscriptionsDeleted` (`ids`)                                         |
| `sendRestockNotificationsWorkflow`   | `variant_ids?` (all pending when omitted), `limit?` (default 1000)                                    | `restockNotificationsSent` (`restocked`: subscription, variant, availability) |

The plugin runs `sendRestockNotificationsWorkflow`:

- from the subscriber `back-in-stock-restock-notification`, for the variants touched by `inventory-level.created`, `inventory-level.updated`, `reservation-item.updated`, `reservation-item.deleted` and `product-variant.updated`;
- from the job `back-in-stock-send-restock-notifications`, every hour at minute 0, for every pending subscription (1000 per run, oldest first).

Run it yourself to send now, for example after a stock import that skips the inventory workflows:

```ts
await sendRestockNotificationsWorkflow(container).run({ input: {} });
```

## Extend

Send extra fields in `additional_data` and handle them in the hook, for example to subscribe the shopper to a newsletter:

```ts
// src/api/middlewares.ts
import { defineMiddlewares } from "@medusajs/framework/http";
import { z } from "@medusajs/framework/zod";

export default defineMiddlewares({
  routes: [
    {
      method: ["POST"],
      matcher: "/store/restock-subscriptions",
      additionalDataValidator: { newsletter: z.boolean().optional() },
    },
  ],
});
```

```ts
// src/workflows/hooks/restock-subscription-created.ts
import { createRestockSubscriptionWorkflow } from "@topo-js/medusa-plugin-back-in-stock/workflows";

createRestockSubscriptionWorkflow.hooks.restockSubscriptionCreated(
  async ({ restock_subscription, additional_data }, { container }) => {
    if (additional_data?.newsletter) {
      // add restock_subscription.email to the newsletter...
    }
  },
);
```

`restockNotificationsSent` runs after the emails, for instance to track them in analytics.

## Development

```bash
npm install
npm run build                       # medusa plugin:build, into .medusa/server
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration:http       # needs Postgres and a build (runs in CI)
npx medusa plugin:db:generate       # after changing a model
```

The HTTP integration tests boot a bare Medusa app (`integration-tests/app/medusa-config.ts`, with the local notification provider for `email`) that loads the plugin from its build, so run `npm run build` first. They create their own database with `DB_HOST`, `DB_PORT`, `DB_USERNAME` and `DB_PASSWORD`.

To try it in a Medusa app while developing, run `npx medusa plugin:publish` here and `npx medusa plugin:add @topo-js/medusa-plugin-back-in-stock` in the app, then `npm run dev` here to rebuild on change.

## Release

```bash
npm version minor        # or patch / major
git push --follow-tags   # the Release workflow publishes the tag to npm
```

The workflow publishes with npm [Trusted Publishing](https://docs.npmjs.com/trusted-publishers), no token. The first version is published by hand (`npm publish --access public`).

## License

MIT
