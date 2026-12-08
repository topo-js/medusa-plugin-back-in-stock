import { restockSubscriptionFilters } from "../helpers";

describe("restockSubscriptionFilters", () => {
  it("passes id filters through", () => {
    expect(restockSubscriptionFilters({ variant_id: ["v1"] })).toEqual({
      variant_id: ["v1"],
    });
  });

  it("searches the email", () => {
    expect(restockSubscriptionFilters({ q: " Ana " })).toEqual({
      email: { $ilike: "%ana%" },
    });
  });

  it("maps the status to notified_at", () => {
    expect(restockSubscriptionFilters({ status: "pending" })).toEqual({
      notified_at: null,
    });
    expect(restockSubscriptionFilters({ status: "notified" })).toEqual({
      notified_at: { $ne: null },
    });
  });
});
