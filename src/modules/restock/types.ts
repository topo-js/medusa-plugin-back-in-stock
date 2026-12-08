// Options of the plugin entry in medusa-config.ts. They reach the restock
// module, which hands them to the workflows.
export type RestockModuleOptions = {
  // Notification Module template of the restock email. Default "variant-restock".
  template?: string;
  // Notification channel. Default "email".
  channel?: string;
  // Accept subscriptions to variants that are in stock. Default false: the
  // store route answers 400, as the shopper can buy it now.
  allowInStock?: boolean;
};

export const DEFAULT_RESTOCK_TEMPLATE = "variant-restock";
export const DEFAULT_RESTOCK_CHANNEL = "email";
