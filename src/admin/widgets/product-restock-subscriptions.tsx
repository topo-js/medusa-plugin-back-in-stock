import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type {
  AdminProduct,
  DetailWidgetProps,
} from "@medusajs/framework/types";
import { Badge, Container, Heading, Text } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useRestockSubscriptions } from "../lib/queries";

// Enough for any product's pending requests; the page lists them all.
const LIMIT = 1000;

// How many shoppers wait for each variant of the product.
const ProductRestockSubscriptionsWidget = ({
  data: product,
}: DetailWidgetProps<AdminProduct>) => {
  const { t } = useTranslation();
  const { data, isLoading } = useRestockSubscriptions({
    product_id: product.id,
    status: "pending",
    limit: LIMIT,
    offset: 0,
    fields: "id,variant_id,product_variant.title,product_variant.sku",
  });

  const variants = new Map<
    string,
    { title: string; sku: string | null; count: number }
  >();

  for (const subscription of data?.restock_subscriptions ?? []) {
    const current = variants.get(subscription.variant_id);
    variants.set(subscription.variant_id, {
      title: subscription.product_variant?.title ?? subscription.variant_id,
      sku: subscription.product_variant?.sku ?? null,
      count: (current?.count ?? 0) + 1,
    });
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">{t("topojsBackInStock.widget.title")}</Heading>
        <Link
          to={`/restock-subscriptions?product_id=${product.id}`}
          className="text-ui-fg-interactive txt-compact-small-plus"
        >
          {t("topojsBackInStock.widget.viewAll")}
        </Link>
      </div>
      {!isLoading && !variants.size ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsBackInStock.widget.empty")}
          </Text>
        </div>
      ) : (
        [...variants].map(([id, variant]) => (
          <div
            key={id}
            className="flex items-center justify-between gap-x-3 px-6 py-3"
          >
            <div className="flex flex-col">
              <Text size="small" weight="plus">
                {variant.title}
              </Text>
              {variant.sku && (
                <Text size="xsmall" className="text-ui-fg-subtle">
                  {variant.sku}
                </Text>
              )}
            </div>
            <Badge size="2xsmall" color="orange">
              {t("topojsBackInStock.widget.waiting", { count: variant.count })}
            </Badge>
          </div>
        ))
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "product.details.side.after",
});

export default ProductRestockSubscriptionsWidget;
