import {
  eventIds,
  getRestockEventVariantIds,
  RESTOCK_EVENTS,
  restockEventSource,
} from "../restock-events";
import type { MedusaContainer } from "@medusajs/framework/types";

const containerWith = (data: unknown[]) => {
  const graph = jest.fn().mockResolvedValue({ data });

  return {
    graph,
    container: {
      resolve: () => ({ graph }),
    } as unknown as MedusaContainer,
  };
};

describe("eventIds", () => {
  it("reads { id }, lists of payloads and lists of ids, without duplicates", () => {
    expect(eventIds({ id: "a" })).toEqual(["a"]);
    expect(eventIds([{ id: "a" }, { id: "b" }, { id: "a" }])).toEqual(["a", "b"]);
    expect(eventIds({ id: ["a", "b"] })).toEqual(["a", "b"]);
    expect(eventIds(null)).toEqual([]);
    expect(eventIds({ order_id: "o" })).toEqual([]);
  });
});

describe("restockEventSource", () => {
  it("maps every listened event", () => {
    for (const name of RESTOCK_EVENTS) {
      expect(restockEventSource(name)).not.toBeNull();
    }
  });

  it("ignores other events", () => {
    expect(restockEventSource("product.updated")).toBeNull();
  });
});

describe("getRestockEventVariantIds", () => {
  it("returns variant ids from product-variant events without a query", async () => {
    const { container, graph } = containerWith([]);

    await expect(
      getRestockEventVariantIds(container, "product-variant.updated", {
        id: "variant_1",
      }),
    ).resolves.toEqual(["variant_1"]);
    expect(graph).not.toHaveBeenCalled();
  });

  it("resolves inventory levels to their item's variants", async () => {
    const { container, graph } = containerWith([
      { inventory_item: { variants: [{ id: "v1" }, { id: "v2" }] } },
      { inventory_item: { variants: [{ id: "v1" }, null] } },
      { inventory_item: null },
    ]);

    await expect(
      getRestockEventVariantIds(container, "inventory-level.updated", [
        { id: "ilev_1" },
        { id: "ilev_2" },
      ]),
    ).resolves.toEqual(["v1", "v2"]);

    expect(graph).toHaveBeenCalledWith({
      entity: "inventory_level",
      fields: ["inventory_item.variants.id"],
      filters: { id: ["ilev_1", "ilev_2"] },
      withDeleted: true,
    });
  });

  it("reads deleted reservations", async () => {
    const { container, graph } = containerWith([
      { inventory_item: { variants: [{ id: "v3" }] } },
    ]);

    await expect(
      getRestockEventVariantIds(container, "reservation-item.deleted", {
        id: "resitem_1",
      }),
    ).resolves.toEqual(["v3"]);
    expect(graph.mock.calls[0][0].entity).toBe("reservation_item");
  });

  it("ignores events with no ids", async () => {
    const { container, graph } = containerWith([]);

    await expect(
      getRestockEventVariantIds(container, "inventory-level.updated", {}),
    ).resolves.toEqual([]);
    expect(graph).not.toHaveBeenCalled();
  });
});
