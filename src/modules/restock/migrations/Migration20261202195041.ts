import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202195041 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_restock_subscription" drop constraint if exists "topojs_restock_subscription_variant_id_sales_channel_id_email_unique";`,
    );
    this.addSql(
      `create table if not exists "topojs_restock_subscription" ("id" text not null, "email" text not null, "customer_id" text null, "variant_id" text not null, "product_id" text not null, "sales_channel_id" text not null, "locale" text null, "notified_at" timestamptz null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_restock_subscription_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_restock_subscription_deleted_at" ON "topojs_restock_subscription" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_topojs_restock_subscription_variant_id_sales_channel_id_email_unique" ON "topojs_restock_subscription" ("variant_id", "sales_channel_id", "email") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_restock_subscription_product_id" ON "topojs_restock_subscription" ("product_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_restock_subscription_customer_id" ON "topojs_restock_subscription" ("customer_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_restock_subscription_notified_at" ON "topojs_restock_subscription" ("notified_at") WHERE deleted_at IS NULL;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "topojs_restock_subscription" cascade;`);
  }
}
