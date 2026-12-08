import { defineRouteConfig } from "@medusajs/admin-sdk";
import {
  Badge,
  Button,
  Container,
  createDataTableColumnHelper,
  createDataTableFilterHelper,
  DataTable,
  type DataTableFilteringState,
  type DataTablePaginationState,
  type DataTableSortingState,
  Heading,
  Text,
  toast,
  useDataTable,
  usePrompt,
} from "@medusajs/ui";
import { Thumbnail } from "@medusajs/dashboard/components";
import { Trash } from "@medusajs/icons";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  useDeleteRestockSubscription,
  useRestockSubscriptions,
} from "../../lib/queries";
import type {
  RestockSubscription,
  RestockSubscriptionStatus,
} from "../../lib/types";

const PAGE_SIZE = 20;

const columnHelper = createDataTableColumnHelper<RestockSubscription>();
const filterHelper = createDataTableFilterHelper<RestockSubscription>();

const RestockSubscriptionsPage = () => {
  const { t, i18n } = useTranslation();
  const prompt = usePrompt();
  const navigate = useNavigate();
  const remove = useDeleteRestockSubscription();
  // The product page's widget links here with ?product_id=.
  const [searchParams, setSearchParams] = useSearchParams();
  const productId = searchParams.get("product_id") ?? undefined;

  const [search, setSearch] = useState("");
  const [filtering, setFiltering] = useState<DataTableFilteringState>({});
  const [sorting, setSorting] = useState<DataTableSortingState | null>(null);
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const status = filtering.notified_at as RestockSubscriptionStatus | undefined;

  const { data, isLoading, error } = useRestockSubscriptions({
    q: search,
    status,
    product_id: productId,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    order: sorting ? `${sorting.desc ? "-" : ""}${sorting.id}` : "-created_at",
  });

  useEffect(() => {
    if (error) {
      toast.error(
        t("topojsBackInStock.toast.loadFailed", { message: error.message }),
      );
    }
  }, [error, t]);

  const columns = useMemo(() => {
    const formatDate = (value: string) =>
      new Date(value).toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

    const confirmDelete = async (subscription: RestockSubscription) => {
      const ok = await prompt({
        title: t("topojsBackInStock.deletePrompt.title", {
          email: subscription.email,
        }),
        description: t("topojsBackInStock.deletePrompt.description"),
        confirmText: t("topojsBackInStock.deletePrompt.confirm"),
        cancelText: t("topojsBackInStock.deletePrompt.cancel"),
      });

      if (!ok) {
        return;
      }

      remove.mutate(subscription.id, {
        onSuccess: () => toast.success(t("topojsBackInStock.toast.deleted")),
        onError: (err) =>
          toast.error(
            t("topojsBackInStock.toast.deleteFailed", {
              message: err.message,
            }),
          ),
      });
    };

    return [
      columnHelper.accessor("email", {
        header: t("topojsBackInStock.columns.email"),
        enableSorting: true,
        sortLabel: t("topojsBackInStock.columns.email"),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span>{row.original.email}</span>
            {row.original.customer_id && (
              <Text size="xsmall" className="text-ui-fg-subtle">
                {t("topojsBackInStock.customer")}
              </Text>
            )}
          </div>
        ),
      }),
      columnHelper.display({
        id: "product",
        header: t("topojsBackInStock.columns.product"),
        cell: ({ row }) => {
          const variant = row.original.product_variant;

          return (
            <div className="flex items-center gap-x-3">
              <Thumbnail src={variant?.product?.thumbnail} />
              <div className="flex flex-col">
                <span>
                  {variant?.product?.title ?? row.original.product_id}
                </span>
                <Text size="xsmall" className="text-ui-fg-subtle">
                  {[variant?.title, variant?.sku].filter(Boolean).join(" · ")}
                </Text>
              </div>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: "sales_channel",
        header: t("topojsBackInStock.columns.salesChannel"),
        cell: ({ row }) =>
          row.original.sales_channel?.name ?? row.original.sales_channel_id,
      }),
      columnHelper.accessor("notified_at", {
        header: t("topojsBackInStock.columns.status"),
        cell: ({ getValue }) => {
          const notifiedAt = getValue();

          return notifiedAt ? (
            <Badge size="2xsmall" color="green">
              {t("topojsBackInStock.status.notified", {
                date: formatDate(notifiedAt),
              })}
            </Badge>
          ) : (
            <Badge size="2xsmall" color="orange">
              {t("topojsBackInStock.status.pending")}
            </Badge>
          );
        },
      }),
      columnHelper.accessor("created_at", {
        header: t("topojsBackInStock.columns.createdAt"),
        enableSorting: true,
        sortLabel: t("topojsBackInStock.columns.createdAt"),
        cell: ({ getValue }) => formatDate(getValue()),
      }),
      columnHelper.action({
        actions: [
          {
            label: t("actions.delete"),
            icon: <Trash />,
            onClick: ({ row }) => confirmDelete(row.original),
          },
        ],
      }),
    ];
  }, [i18n.language, prompt, remove, t]);

  const filters = useMemo(
    () => [
      filterHelper.accessor("notified_at", {
        type: "radio",
        label: t("topojsBackInStock.status.label"),
        options: [
          { label: t("topojsBackInStock.status.pending"), value: "pending" },
          {
            label: t("topojsBackInStock.status.notifiedOption"),
            value: "notified",
          },
        ],
      }),
    ],
    [t],
  );

  const table = useDataTable({
    columns,
    filters,
    data: data?.restock_subscriptions ?? [],
    getRowId: (subscription) => subscription.id,
    rowCount: data?.count ?? 0,
    isLoading,
    // @medusajs/ui 4.3 hands over the table row here, not the record its types promise.
    onRowClick: (_, row) =>
      navigate(
        `/products/${
          (row as unknown as { original: RestockSubscription }).original
            .product_id
        }`,
      ),
    search: { state: search, onSearchChange: setSearch },
    filtering: { state: filtering, onFilteringChange: setFiltering },
    sorting: { state: sorting, onSortingChange: setSorting },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">{t("topojsBackInStock.title")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsBackInStock.subtitle")}
          </Text>
        </div>
      </div>
      {productId && (
        <div className="flex items-center justify-between px-6 py-3">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsBackInStock.filteredByProduct")}
          </Text>
          <Button
            size="small"
            variant="transparent"
            onClick={() => setSearchParams({})}
          >
            {t("topojsBackInStock.showAll")}
          </Button>
        </div>
      )}
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-between gap-x-2">
          <DataTable.FilterMenu />
          <div className="flex items-center gap-x-2">
            <DataTable.Search placeholder={t("topojsBackInStock.search")} />
            <DataTable.SortingMenu />
          </div>
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsBackInStock.empty") },
            filtered: { heading: t("topojsBackInStock.noResults") },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "topojsBackInStock.menu",
  translationNs: "translation",
  // Under Products, next to Collections and Categories.
  nested: "/products",
});

export default RestockSubscriptionsPage;
