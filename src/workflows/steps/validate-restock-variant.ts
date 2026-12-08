import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import {
  ContainerRegistrationKeys,
  getVariantAvailability,
  MedusaError,
} from "@medusajs/framework/utils";
import { RESTOCK_MODULE } from "../../modules/restock";
import type RestockModuleService from "../../modules/restock/service";
import { isVariantInStock } from "../utils/restock";

export type ValidateRestockVariantStepInput = {
  variant_id: string;
  sales_channel_id: string;
};

export const validateRestockVariantStepId = "validate-restock-variant";

// The variant must exist, be sold in the sales channel and, unless the
// allowInStock option is set, be out of stock there. Returns its product id.
export const validateRestockVariantStep = createStep(
  validateRestockVariantStepId,
  async (input: ValidateRestockVariantStepInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const { data } = await query.graph({
      entity: "product_variant",
      fields: [
        "id",
        "manage_inventory",
        "allow_backorder",
        "product.id",
        "product.sales_channels.id",
      ],
      filters: { id: input.variant_id },
    });

    const variant = data[0];
    const soldInChannel = variant?.product?.sales_channels?.some(
      (channel) => channel?.id === input.sales_channel_id,
    );

    if (!variant?.product || !soldInChannel) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Variant with id: ${input.variant_id} was not found`,
      );
    }

    const { allowInStock } = await container
      .resolve<RestockModuleService>(RESTOCK_MODULE)
      .getOptions();

    if (!allowInStock) {
      const availability = await getVariantAvailability(query, {
        variant_ids: [variant.id],
        sales_channel_id: input.sales_channel_id,
      });

      if (isVariantInStock(variant, availability[variant.id]?.availability)) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          `Variant with id: ${variant.id} is in stock`,
        );
      }
    }

    return new StepResponse({ product_id: variant.product.id });
  },
);
