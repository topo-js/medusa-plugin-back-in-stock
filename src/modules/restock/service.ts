import { MedusaService } from "@medusajs/framework/utils";
import RestockSubscription from "./models/restock-subscription";
import {
  DEFAULT_RESTOCK_CHANNEL,
  DEFAULT_RESTOCK_TEMPLATE,
  type RestockModuleOptions,
} from "./types";

// Generated CRUD: listRestockSubscriptions, createRestockSubscriptions,
// updateRestockSubscriptions, deleteRestockSubscriptions...
class RestockModuleService extends MedusaService({ RestockSubscription }) {
  protected readonly options_: Required<RestockModuleOptions>;

  // Medusa passes (container, options); both go on to MedusaService.
  constructor(
    ...args: [Record<string, unknown>, RestockModuleOptions?, ...unknown[]]
  ) {
    super(...args);
    const [, options = {}] = args;

    this.options_ = {
      template: options.template || DEFAULT_RESTOCK_TEMPLATE,
      channel: options.channel || DEFAULT_RESTOCK_CHANNEL,
      allowInStock: options.allowInStock ?? false,
    };
  }

  // Async: Medusa requires every public service method to be.
  async getOptions(): Promise<Required<RestockModuleOptions>> {
    return { ...this.options_ };
  }
}

export default RestockModuleService;
