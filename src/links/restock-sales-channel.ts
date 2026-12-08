import { defineLink } from "@medusajs/framework/utils";
import SalesChannelModule from "@medusajs/medusa/sales-channel";
import RestockModule from "../modules/restock";

// Read-only link: Query resolves restock_subscription.sales_channel from
// sales_channel_id, for the admin list.
export default defineLink(
  {
    linkable: RestockModule.linkable.restockSubscription,
    field: "sales_channel_id",
  },
  SalesChannelModule.linkable.salesChannel,
  { readOnly: true },
);
