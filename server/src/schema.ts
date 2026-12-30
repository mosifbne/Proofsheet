import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const briefVersions = sqliteTable("brief_versions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  briefKey: text("brief_key").notNull(),
  version: integer("version").notNull(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  styleRules: text("style_rules").notNull(),
  requiredJson: text("required_json").notNull(),
  forbiddenJson: text("forbidden_json").notNull(),
  paletteJson: text("palette_json").notNull(),
  composition: text("composition").notNull(),
  aspectRatio: text("aspect_ratio").notNull(),
  promptTemplate: text("prompt_template").notNull(),
  intendedUse: text("intended_use").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const assets = sqliteTable("assets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  briefKey: text("brief_key").notNull(),
  briefVersion: integer("brief_version").notNull(),
  batchLabel: text("batch_label").notNull(),
  variantLabel: text("variant_label").notNull(),
  motif: text("motif").notNull(),
  flaw: text("flaw").notNull(),
  seed: integer("seed").notNull(),
  promptText: text("prompt_text").notNull(),
  negativePrompt: text("negative_prompt").notNull(),
  provider: text("provider").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  dominantColorsJson: text("dominant_colors_json").notNull(),
  brightness: real("brightness").notNull(),
  blankScore: real("blank_score").notNull(),
  phash: text("phash").notNull(),
  contentHash: text("content_hash").notNull(),
  status: text("status", {
    enum: ["unreviewed", "approved", "revision", "rejected", "archived"],
  })
    .notNull()
    .default("unreviewed"),
  parentAssetId: integer("parent_asset_id"),
  artParamsJson: text("art_params_json").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const checks = sqliteTable("checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  assetId: integer("asset_id").notNull(),
  checkName: text("check_name").notNull(),
  result: text("result", { enum: ["pass", "flag"] }).notNull(),
  measured: text("measured").notNull(),
  threshold: text("threshold").notNull(),
  detail: text("detail").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  assetId: integer("asset_id").notNull(),
  reviewer: text("reviewer").notNull(),
  decision: text("decision", {
    enum: ["approved", "revision", "rejected", "archived"],
  }).notNull(),
  reasonTagsJson: text("reason_tags_json").notNull(),
  note: text("note").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const exportRecords = sqliteTable("export_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  assetIdsJson: text("asset_ids_json").notNull(),
  manifestHash: text("manifest_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
