// Proofsheet actions. Seeded demo only: no live generation, no external
// APIs, no spending. Automated QA checks flag candidates; only a human
// review action can approve one, and export is approved-only.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import {
  BRIEFS,
  buildRevisionAsset,
  buildSeedAssets,
  hashString,
  runQaChecks,
  type AssetSeed,
  type BriefSeed,
} from "./demo";

const artParamsSchema = z.object({
  bg: z.string(),
  bg2: z.string(),
  primary: z.string(),
  secondary: z.string(),
  accent: z.string(),
  ground: z.string(),
  scale: z.number(),
  offsetX: z.number(),
  offsetY: z.number(),
  flip: z.boolean(),
  extraAppendages: z.boolean(),
  textArtefact: z.boolean(),
  darkOverlay: z.number(),
  blank: z.boolean(),
});

const briefSchema = z.object({
  id: z.number(),
  briefKey: z.string(),
  version: z.number(),
  name: z.string(),
  subject: z.string(),
  styleRules: z.string(),
  required: z.array(z.string()),
  forbidden: z.array(z.string()),
  palette: z.array(z.string()),
  composition: z.string(),
  aspectRatio: z.string(),
  promptTemplate: z.string(),
  intendedUse: z.string(),
  createdAt: z.string(),
});

const checkSchema = z.object({
  id: z.number(),
  checkName: z.string(),
  result: z.enum(["pass", "flag"]),
  measured: z.string(),
  threshold: z.string(),
  detail: z.string(),
});

const reviewSchema = z.object({
  id: z.number(),
  reviewer: z.string(),
  decision: z.enum(["approved", "revision", "rejected", "archived"]),
  reasonTags: z.array(z.string()),
  note: z.string(),
  createdAt: z.string(),
});

const assetSchema = z.object({
  id: z.number(),
  briefKey: z.string(),
  briefVersion: z.number(),
  batchLabel: z.string(),
  variantLabel: z.string(),
  motif: z.string(),
  seed: z.number(),
  promptText: z.string(),
  negativePrompt: z.string(),
  provider: z.string(),
  width: z.number(),
  height: z.number(),
  dominantColors: z.array(z.string()),
  brightness: z.number(),
  blankScore: z.number(),
  phash: z.string(),
  contentHash: z.string(),
  status: z.enum(["unreviewed", "approved", "revision", "rejected", "archived"]),
  parentAssetId: z.number().nullable(),
  artParams: artParamsSchema,
  createdAt: z.string(),
  checks: z.array(checkSchema),
  reviews: z.array(reviewSchema),
});

function parseJsonArray(text: string): string[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

// A few seeded human decisions so progress, filters and export are
// demonstrable on first open. Reviewer is labelled as seeded demo data.
const SEEDED_DECISIONS: Record<
  string,
  { decision: "approved" | "revision" | "rejected"; tags: string[]; note: string }
> = {
  "glasswing-river-moth:A": {
    decision: "approved",
    tags: [],
    note: "Clean plate, wings read well at print size. (seeded demo decision)",
  },
  "paperbark-lantern-plant:A": {
    decision: "approved",
    tags: [],
    note: "Pods glow without tipping into fire. (seeded demo decision)",
  },
  "sailfin-mudskipper:A": {
    decision: "approved",
    tags: [],
    note: "Sail fin is the hero, exactly as briefed. (seeded demo decision)",
  },
  "speckled-bank-frog:A": {
    decision: "approved",
    tags: [],
    note: "Four legs, speckles present, stone reads. (seeded demo decision)",
  },
  "moon-lily:A": {
    decision: "approved",
    tags: [],
    note: "Back-cover candidate. (seeded demo decision)",
  },
  "reed-kinglet:B": {
    decision: "rejected",
    tags: ["palette"],
    note: "Neon drift — would break series consistency. (seeded demo decision)",
  },
  "umbrella-fern:B": {
    decision: "rejected",
    tags: ["off-brief"],
    note: "Nearly empty frame, subject missing. (seeded demo decision)",
  },
  "jewel-bank-beetle:B": {
    decision: "revision",
    tags: ["anatomy"],
    note: "Count the legs — QA checks passed it, a human caught it. (seeded demo decision)",
  },
};

async function insertAssetWithChecks(
  ctx: Ctx,
  asset: AssetSeed,
  brief: BriefSeed,
  siblings: AssetSeed[],
): Promise<number> {
  const db = ctx.db<typeof schema>();
  const [row] = await db
    .insert(schema.assets)
    .values({
      briefKey: asset.briefKey,
      briefVersion: asset.briefVersion,
      batchLabel: asset.batchLabel,
      variantLabel: asset.variantLabel,
      motif: asset.motif,
      flaw: asset.flaw,
      seed: asset.seed,
      promptText: asset.promptText,
      negativePrompt: asset.negativePrompt,
      provider: asset.provider,
      width: asset.width,
      height: asset.height,
      dominantColorsJson: JSON.stringify(asset.dominantColors),
      brightness: asset.brightness,
      blankScore: asset.blankScore,
      phash: asset.phash,
      contentHash: asset.contentHash,
      status: asset.status,
      parentAssetId: asset.parentAssetId,
      artParamsJson: JSON.stringify(asset.artParams),
    })
    .returning();
  if (!row) throw new Error("asset insert returned no rows");
  const checks = runQaChecks(asset, brief, siblings);
  await db.insert(schema.checks).values(
    checks.map((c) => ({
      assetId: row.id,
      checkName: c.checkName,
      result: c.result,
      measured: c.measured,
      threshold: c.threshold,
      detail: c.detail,
    })),
  );
  return row.id;
}

async function seedDemoData(ctx: Ctx): Promise<{ briefs: number; assets: number }> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.briefVersions).limit(1);
  if (existing.length > 0) {
    const all = await db.select().from(schema.assets);
    return { briefs: BRIEFS.length, assets: all.length };
  }

  for (const brief of BRIEFS) {
    await db.insert(schema.briefVersions).values({
      briefKey: brief.briefKey,
      version: 1,
      name: brief.name,
      subject: brief.subject,
      styleRules: brief.styleRules,
      requiredJson: JSON.stringify(brief.required),
      forbiddenJson: JSON.stringify(brief.forbidden),
      paletteJson: JSON.stringify(brief.palette),
      composition: brief.composition,
      aspectRatio: brief.aspectRatio,
      promptTemplate: brief.promptTemplate,
      intendedUse: brief.intendedUse,
    });
  }

  const seedAssets = buildSeedAssets();
  const idByKeyVariant = new Map<string, number>();
  let assetCount = 0;
  for (const asset of seedAssets) {
    const brief = BRIEFS.find((b) => b.briefKey === asset.briefKey);
    if (!brief) continue;
    const siblings = seedAssets.filter((a) => a.briefKey === asset.briefKey);
    const seeded = SEEDED_DECISIONS[`${asset.briefKey}:${asset.variantLabel}`];
    const withStatus: AssetSeed = seeded ? { ...asset, status: seeded.decision } : asset;
    const id = await insertAssetWithChecks(ctx, withStatus, brief, siblings);
    idByKeyVariant.set(`${asset.briefKey}:${asset.variantLabel}`, id);
    assetCount++;
    if (seeded) {
      await db.insert(schema.reviews).values({
        assetId: id,
        reviewer: "Demo reviewer (seeded)",
        decision: seeded.decision,
        reasonTagsJson: JSON.stringify(seeded.tags),
        note: seeded.note,
      });
    }
  }

  // Seeded revision lineage: the beetle sent back for anatomy already has a
  // clean revision child waiting in the queue.
  const beetleBrief = BRIEFS.find((b) => b.briefKey === "jewel-bank-beetle");
  const beetleParent = seedAssets.find(
    (a) => a.briefKey === "jewel-bank-beetle" && a.variantLabel === "B",
  );
  const beetleParentId = idByKeyVariant.get("jewel-bank-beetle:B");
  if (beetleBrief && beetleParent && beetleParentId) {
    const child = buildRevisionAsset(beetleParent, beetleBrief, ["anatomy"]);
    child.parentAssetId = beetleParentId;
    const siblings = seedAssets.filter((a) => a.briefKey === "jewel-bank-beetle");
    await insertAssetWithChecks(ctx, child, beetleBrief, [...siblings, child]);
    assetCount++;
  }

  return { briefs: BRIEFS.length, assets: assetCount };
}

async function loadState(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const briefRows = await db
    .select()
    .from(schema.briefVersions)
    .orderBy(asc(schema.briefVersions.briefKey), asc(schema.briefVersions.version));
  const assetRows = await db.select().from(schema.assets).orderBy(asc(schema.assets.id));
  const checkRows = await db.select().from(schema.checks).orderBy(asc(schema.checks.id));
  const reviewRows = await db.select().from(schema.reviews).orderBy(asc(schema.reviews.id));
  const exportRows = await db
    .select()
    .from(schema.exportRecords)
    .orderBy(desc(schema.exportRecords.id))
    .limit(10);

  return {
    briefs: briefRows.map((b) => ({
      id: b.id,
      briefKey: b.briefKey,
      version: b.version,
      name: b.name,
      subject: b.subject,
      styleRules: b.styleRules,
      required: parseJsonArray(b.requiredJson),
      forbidden: parseJsonArray(b.forbiddenJson),
      palette: parseJsonArray(b.paletteJson),
      composition: b.composition,
      aspectRatio: b.aspectRatio,
      promptTemplate: b.promptTemplate,
      intendedUse: b.intendedUse,
      createdAt: b.createdAt.toISOString(),
    })),
    assets: assetRows.map((a) => ({
      id: a.id,
      briefKey: a.briefKey,
      briefVersion: a.briefVersion,
      batchLabel: a.batchLabel,
      variantLabel: a.variantLabel,
      motif: a.motif,
      seed: a.seed,
      promptText: a.promptText,
      negativePrompt: a.negativePrompt,
      provider: a.provider,
      width: a.width,
      height: a.height,
      dominantColors: parseJsonArray(a.dominantColorsJson),
      brightness: a.brightness,
      blankScore: a.blankScore,
      phash: a.phash,
      contentHash: a.contentHash,
      status: a.status,
      parentAssetId: a.parentAssetId,
      artParams: artParamsSchema.parse(JSON.parse(a.artParamsJson) as unknown),
      createdAt: a.createdAt.toISOString(),
      checks: checkRows
        .filter((c) => c.assetId === a.id)
        .map((c) => ({
          id: c.id,
          checkName: c.checkName,
          result: c.result,
          measured: c.measured,
          threshold: c.threshold,
          detail: c.detail,
        })),
      reviews: reviewRows
        .filter((r) => r.assetId === a.id)
        .map((r) => ({
          id: r.id,
          reviewer: r.reviewer,
          decision: r.decision,
          reasonTags: parseJsonArray(r.reasonTagsJson),
          note: r.note,
          createdAt: r.createdAt.toISOString(),
        })),
    })),
    exports: exportRows.map((e) => ({
      id: e.id,
      assetIds: parseJsonArray(e.assetIdsJson).map(Number),
      manifestHash: e.manifestHash,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

const stateResponse = z.object({
  briefs: z.array(briefSchema),
  assets: z.array(assetSchema),
  exports: z.array(
    z.object({
      id: z.number(),
      assetIds: z.array(z.number()),
      manifestHash: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export const Actions = {
  getState: defineAction({
    description:
      "Returns the full Proofsheet demo state: versioned briefs, candidate assets with QA checks and review history, and past exports. Seeds the fictional demo dataset on first load.",
    request: z.object({}),
    response: stateResponse,
    async handler(ctx): Promise<z.infer<typeof stateResponse>> {
      await seedDemoData(ctx);
      return loadState(ctx);
    },
  }),

  seedDemo: defineAction({
    description:
      "Seeds the fictional Field Notes demo dataset once if the demo is empty; a no-op afterwards.",
    request: z.object({}),
    response: z.object({ briefs: z.number(), assets: z.number() }),
    async handler(ctx) {
      const result = await seedDemoData(ctx);
      ctx.invalidateQueries();
      return result;
    },
  }),

  resetDemo: defineAction({
    description:
      "Wipes all demo state and re-seeds the fictional Field Notes dataset to its starting point.",
    request: z.object({}),
    response: z.object({ briefs: z.number(), assets: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.reviews);
      await db.delete(schema.checks);
      await db.delete(schema.assets);
      await db.delete(schema.briefVersions);
      await db.delete(schema.exportRecords);
      const result = await seedDemoData(ctx);
      ctx.invalidateQueries();
      return result;
    },
  }),

  createBriefVersion: defineAction({
    description:
      "Creates a new version of a brief from edited fields; previous versions are kept untouched.",
    request: z.object({
      briefKey: z.string().min(1),
      subject: z.string().trim().min(1).max(300),
      styleRules: z.string().trim().min(1).max(400),
      required: z.array(z.string().trim().min(1).max(80)).min(1).max(10),
      forbidden: z.array(z.string().trim().min(1).max(80)).max(10),
      palette: z
        .array(z.string().regex(/^#[0-9a-fA-F]{6}$/, "Palette colours must be #rrggbb"))
        .min(2)
        .max(8),
      composition: z.string().trim().min(1).max(300),
      aspectRatio: z.string().regex(/^\d+:\d+$/, "Aspect ratio must look like 4:3"),
      promptTemplate: z.string().trim().min(1).max(500),
      intendedUse: z.string().trim().min(1).max(120),
    }),
    response: z.object({ briefKey: z.string(), version: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const versions = await db
        .select()
        .from(schema.briefVersions)
        .where(eq(schema.briefVersions.briefKey, args.briefKey))
        .orderBy(desc(schema.briefVersions.version));
      const latest = versions[0];
      if (!latest) throw new Error(`Unknown brief: ${args.briefKey}`);
      const version = latest.version + 1;
      await db.insert(schema.briefVersions).values({
        briefKey: args.briefKey,
        version,
        name: latest.name,
        subject: args.subject,
        styleRules: args.styleRules,
        requiredJson: JSON.stringify(args.required),
        forbiddenJson: JSON.stringify(args.forbidden),
        paletteJson: JSON.stringify(args.palette),
        composition: args.composition,
        aspectRatio: args.aspectRatio,
        promptTemplate: args.promptTemplate,
        intendedUse: args.intendedUse,
      });
      ctx.invalidateQueries();
      return { briefKey: args.briefKey, version };
    },
  }),

  reviewAsset: defineAction({
    description:
      "Records a human review decision (approve, request revision, or reject) with reason tags and a note. Requesting revision creates a clean seeded revision child linked to the parent asset.",
    request: z.object({
      assetId: z.number().int().positive(),
      decision: z.enum(["approved", "revision", "rejected"]),
      reasonTags: z.array(z.string().max(40)).max(8).default([]),
      note: z.string().max(600).default(""),
      reviewer: z.string().trim().min(1).max(60).default("Mo"),
    }),
    response: z.object({
      assetId: z.number(),
      status: z.enum(["approved", "revision", "rejected"]),
      revisionAssetId: z.number().nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [asset] = await db
        .select()
        .from(schema.assets)
        .where(eq(schema.assets.id, args.assetId));
      if (!asset) throw new Error("That candidate no longer exists.");
      await db
        .update(schema.assets)
        .set({ status: args.decision })
        .where(eq(schema.assets.id, args.assetId));
      await db.insert(schema.reviews).values({
        assetId: args.assetId,
        reviewer: args.reviewer,
        decision: args.decision,
        reasonTagsJson: JSON.stringify(args.reasonTags),
        note: args.note,
      });

      let revisionAssetId: number | null = null;
      if (args.decision === "revision") {
        const briefSeed = BRIEFS.find((b) => b.briefKey === asset.briefKey);
        const [briefRow] = await db
          .select()
          .from(schema.briefVersions)
          .where(eq(schema.briefVersions.briefKey, asset.briefKey))
          .orderBy(desc(schema.briefVersions.version));
        if (briefSeed && briefRow) {
          const briefForQa: BriefSeed = {
            ...briefSeed,
            palette: parseJsonArray(briefRow.paletteJson),
            aspectRatio: briefRow.aspectRatio,
          };
          const child = buildRevisionAsset(asset, briefForQa, args.reasonTags);
          child.parentAssetId = asset.id;
          child.briefVersion = briefRow.version;
          const siblingRows = await db
            .select()
            .from(schema.assets)
            .where(eq(schema.assets.briefKey, asset.briefKey));
          const siblings: AssetSeed[] = siblingRows.map((r) => ({
            briefKey: r.briefKey,
            briefVersion: r.briefVersion,
            batchLabel: r.batchLabel,
            variantLabel: r.variantLabel,
            motif: r.motif,
            flaw: r.flaw,
            seed: r.seed,
            promptText: r.promptText,
            negativePrompt: r.negativePrompt,
            provider: r.provider,
            width: r.width,
            height: r.height,
            dominantColors: parseJsonArray(r.dominantColorsJson),
            brightness: r.brightness,
            blankScore: r.blankScore,
            phash: r.phash,
            contentHash: r.contentHash,
            status: r.status,
            parentAssetId: r.parentAssetId,
            artParams: artParamsSchema.parse(JSON.parse(r.artParamsJson) as unknown),
          }));
          revisionAssetId = await insertAssetWithChecks(ctx, child, briefForQa, [
            ...siblings,
            child,
          ]);
        }
      }
      ctx.invalidateQueries();
      return { assetId: args.assetId, status: args.decision, revisionAssetId };
    },
  }),

  pickWinner: defineAction({
    description:
      "Approves the chosen variant from a comparison and archives the other compared variants with the reason recorded.",
    request: z.object({
      winnerId: z.number().int().positive(),
      otherIds: z.array(z.number().int().positive()).min(1).max(3),
      reviewer: z.string().trim().min(1).max(60).default("Mo"),
    }),
    response: z.object({ winnerId: z.number(), archivedIds: z.array(z.number()) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [winner] = await db
        .select()
        .from(schema.assets)
        .where(eq(schema.assets.id, args.winnerId));
      if (!winner) throw new Error("That candidate no longer exists.");
      await db
        .update(schema.assets)
        .set({ status: "approved" })
        .where(eq(schema.assets.id, args.winnerId));
      await db.insert(schema.reviews).values({
        assetId: args.winnerId,
        reviewer: args.reviewer,
        decision: "approved",
        reasonTagsJson: JSON.stringify([]),
        note: "Picked as winner in variant comparison.",
      });
      for (const otherId of args.otherIds) {
        await db
          .update(schema.assets)
          .set({ status: "archived" })
          .where(eq(schema.assets.id, otherId));
        await db.insert(schema.reviews).values({
          assetId: otherId,
          reviewer: args.reviewer,
          decision: "archived",
          reasonTagsJson: JSON.stringify(["superseded"]),
          note: `Archived after comparison — variant ${winner.variantLabel} was picked instead.`,
        });
      }
      ctx.invalidateQueries();
      return { winnerId: args.winnerId, archivedIds: args.otherIds };
    },
  }),

  exportApproved: defineAction({
    description:
      "Builds an approved-only export: a provenance manifest.json and summary.csv for every human-approved asset. Unapproved assets are never included.",
    request: z.object({}),
    response: z.object({
      count: z.number(),
      manifestJson: z.string(),
      summaryCsv: z.string(),
      manifestHash: z.string(),
      files: z.array(z.object({ assetId: z.number(), filename: z.string() })),
    }),
    async handler(ctx) {
      const state = await loadState(ctx);
      const approved = state.assets.filter((a) => a.status === "approved");
      if (approved.length === 0) {
        throw new Error("Nothing approved yet — approve at least one candidate before exporting.");
      }
      const filenameFor = (a: (typeof approved)[number]) =>
        `field-notes_${a.briefKey}_v${a.briefVersion}_${a.variantLabel.replace("′", "-rev")}.svg`;
      const manifest = {
        product: "Proofsheet",
        dataset: "Field Notes: Brisbane Riverbank (fictional demo data — invented species, no client material)",
        exportedAt: new Date().toISOString(),
        approvalRule:
          "Every file below was approved by a human reviewer. Automated QA checks flag candidates; they never approve.",
        assets: approved.map((a) => {
          const brief = state.briefs.find(
            (b) => b.briefKey === a.briefKey && b.version === a.briefVersion,
          );
          return {
            filename: filenameFor(a),
            brief: brief?.name ?? a.briefKey,
            briefKey: a.briefKey,
            briefVersion: a.briefVersion,
            batch: a.batchLabel,
            variant: a.variantLabel,
            status: a.status,
            provider: a.provider,
            seed: a.seed,
            prompt: a.promptText,
            negativePrompt: a.negativePrompt,
            dimensions: `${a.width}x${a.height}`,
            contentHash: a.contentHash,
            perceptualHash: a.phash,
            parentAssetId: a.parentAssetId,
            qaChecks: a.checks.map((c) => ({
              check: c.checkName,
              result: c.result,
              measured: c.measured,
              threshold: c.threshold,
            })),
            reviews: a.reviews.map((r) => ({
              reviewer: r.reviewer,
              decision: r.decision,
              reasonTags: r.reasonTags,
              note: r.note,
              at: r.createdAt,
            })),
          };
        }),
      };
      const manifestJson = JSON.stringify(manifest, null, 2);
      const csvEscape = (v: string) => `"${v.replace(/"/g, '""')}"`;
      const header =
        "filename,brief,brief_version,variant,status,provider,seed,dimensions,content_hash,qa_flags,approved_by";
      const lines = approved.map((a) => {
        const brief = state.briefs.find(
          (b) => b.briefKey === a.briefKey && b.version === a.briefVersion,
        );
        const approver = [...a.reviews].reverse().find((r) => r.decision === "approved");
        return [
          filenameFor(a),
          brief?.name ?? a.briefKey,
          String(a.briefVersion),
          a.variantLabel,
          a.status,
          a.provider,
          String(a.seed),
          `${a.width}x${a.height}`,
          a.contentHash,
          String(a.checks.filter((c) => c.result === "flag").length),
          approver?.reviewer ?? "",
        ]
          .map(csvEscape)
          .join(",");
      });
      const summaryCsv = [header, ...lines].join("\n") + "\n";
      const manifestHash = hashString(manifestJson);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.exportRecords).values({
        assetIdsJson: JSON.stringify(approved.map((a) => a.id)),
        manifestHash,
      });
      ctx.invalidateQueries();
      return {
        count: approved.length,
        manifestJson,
        summaryCsv,
        manifestHash,
        files: approved.map((a) => ({ assetId: a.id, filename: filenameFor(a) })),
      };
    },
  }),
} satisfies ActionsModule;
