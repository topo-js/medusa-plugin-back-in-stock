import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

// Events after which a variant can be bought again: stock added or a new
// location (inventory levels), stock released by a canceled order or an
// edited reservation, or a variant that stops tracking inventory or starts
// allowing backorders.
export const RESTOCK_EVENTS = [
  "inventory-level.created",
  "inventory-level.updated",
  "reservation-item.updated",
  "reservation-item.deleted",
  "product-variant.updated",
];

type EventPayload = { id?: string | string[] };

// Core events carry { id }; some emitters send a list of them or { id: [...] }.
export const eventIds = (data: unknown): string[] => [
  ...new Set(
    ([] as unknown[])
      .concat(data)
      .filter(
        (payload): payload is EventPayload =>
          !!payload && typeof payload === "object",
      )
      .flatMap((payload) => ([] as unknown[]).concat(payload.id))
      .filter((id): id is string => typeof id === "string" && !!id),
  ),
];

// The entity whose id an event carries, and the path from it to the variants.
export const restockEventSource = (
  name: string,
): { entity: string; variantsPath: string | null } | null => {
  switch (name.split(".")[0]) {
    case "product-variant":
      return { entity: "product_variant", variantsPath: null };
    case "inventory-level":
      return {
        entity: "inventory_level",
        variantsPath: "inventory_item.variants",
      };
    case "reservation-item":
      return {
        entity: "reservation_item",
        variantsPath: "inventory_item.variants",
      };
    default:
      return null;
  }
};

type WithVariants = {
  inventory_item?: { variants?: ({ id: string } | null)[] | null } | null;
};

// The ids of the variants an event may have put back in stock.
export const getRestockEventVariantIds = async (
  container: MedusaContainer,
  name: string,
  data: unknown,
): Promise<string[]> => {
  const source = restockEventSource(name);
  const ids = eventIds(data);

  if (!source || !ids.length) {
    return [];
  }

  if (!source.variantsPath) {
    return ids;
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: records } = await query.graph({
    entity: source.entity,
    fields: [`${source.variantsPath}.id`],
    filters: { id: ids },
    // A deleted reservation is soft deleted: its item is still there.
    withDeleted: true,
  });

  return [
    ...new Set(
      (records as WithVariants[]).flatMap(
        (record) =>
          record.inventory_item?.variants
            ?.map((variant) => variant?.id)
            .filter((id): id is string => !!id) ?? [],
      ),
    ),
  ];
};
