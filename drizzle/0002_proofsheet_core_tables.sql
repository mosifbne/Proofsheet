DROP TABLE entry_details;
--> statement-breakpoint
DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE brief_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brief_key TEXT NOT NULL,
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  style_rules TEXT NOT NULL,
  required_json TEXT NOT NULL,
  forbidden_json TEXT NOT NULL,
  palette_json TEXT NOT NULL,
  composition TEXT NOT NULL,
  aspect_ratio TEXT NOT NULL,
  prompt_template TEXT NOT NULL,
  intended_use TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brief_key TEXT NOT NULL,
  brief_version INTEGER NOT NULL,
  batch_label TEXT NOT NULL,
  variant_label TEXT NOT NULL,
  motif TEXT NOT NULL,
  flaw TEXT NOT NULL,
  seed INTEGER NOT NULL,
  prompt_text TEXT NOT NULL,
  negative_prompt TEXT NOT NULL,
  provider TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  dominant_colors_json TEXT NOT NULL,
  brightness REAL NOT NULL,
  blank_score REAL NOT NULL,
  phash TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unreviewed',
  parent_asset_id INTEGER,
  art_params_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  check_name TEXT NOT NULL,
  result TEXT NOT NULL,
  measured TEXT NOT NULL,
  threshold TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  reviewer TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason_tags_json TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE export_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_ids_json TEXT NOT NULL,
  manifest_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
