import {
  resolveSalesChannelId,
  toStoreRestockSubscription,
} from "../helpers";

const req = (sales_channel_ids: string[]) => ({
  publishable_key_context: { key: "pk_test", sales_channel_ids },
});

describe("resolveSalesChannelId", () => {
  it("uses the key's only sales channel", () => {
    expect(resolveSalesChannelId(req(["sc_1"]))).toBe("sc_1");
  });

  it("accepts a requested channel of the key", () => {
    expect(resolveSalesChannelId(req(["sc_1", "sc_2"]), "sc_2")).toBe("sc_2");
  });

  it("rejects a channel the key doesn't have", () => {
    expect(() => resolveSalesChannelId(req(["sc_1"]), "sc_2")).toThrow(
      "not associated",
    );
  });

  it("asks for a channel when the key has several or none", () => {
    expect(() => resolveSalesChannelId(req(["sc_1", "sc_2"]))).toThrow(
      "sales_channel_id",
    );
    expect(() => resolveSalesChannelId(req([]))).toThrow("sales channel");
  });
});

describe("toStoreRestockSubscription", () => {
  it("leaves out the customer id and metadata", () => {
    const result = toStoreRestockSubscription({
      id: "rsub_1",
      email: "ana@example.com",
      customer_id: "cus_1",
      metadata: { a: 1 },
      variant_id: "v1",
    });

    expect(result).toMatchObject({ id: "rsub_1", variant_id: "v1" });
    expect(result).not.toHaveProperty("customer_id");
    expect(result).not.toHaveProperty("metadata");
  });
});
