// Seeded demo dataset for Proofsheet: "Field Notes: Brisbane Riverbank".
// Every species, brief and candidate here is fictional and invented for this
// demo. No client material, no live generation, no external APIs. Candidate
// artwork is rendered in-app as original SVG illustration from artParams.

export interface BriefSeed {
  briefKey: string;
  name: string;
  motif: string;
  subject: string;
  styleRules: string;
  required: string[];
  forbidden: string[];
  palette: string[];
  composition: string;
  aspectRatio: string;
  promptTemplate: string;
  intendedUse: string;
}

export interface ArtParams {
  bg: string;
  bg2: string;
  primary: string;
  secondary: string;
  accent: string;
  ground: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  flip: boolean;
  extraAppendages: boolean;
  textArtefact: boolean;
  darkOverlay: number;
  blank: boolean;
}

export interface AssetSeed {
  briefKey: string;
  briefVersion: number;
  batchLabel: string;
  variantLabel: string;
  motif: string;
  flaw: string;
  seed: number;
  promptText: string;
  negativePrompt: string;
  provider: string;
  width: number;
  height: number;
  dominantColors: string[];
  brightness: number;
  blankScore: number;
  phash: string;
  contentHash: string;
  status: "unreviewed" | "approved" | "revision" | "rejected" | "archived";
  parentAssetId: number | null;
  artParams: ArtParams;
}

export interface CheckSeed {
  checkName: string;
  result: "pass" | "flag";
  measured: string;
  threshold: string;
  detail: string;
}

export const PROVIDER_LABEL = "seeded demo";
export const NEGATIVE_PROMPT =
  "no text, no watermark, no people, no buildings, no horror mood, single subject only";

const STYLE =
  "Flat naturalist field-guide plate, soft gouache shapes, calm riverbank backdrop, generous margin around a single subject.";

export const BRIEFS: BriefSeed[] = [
  {
    briefKey: "glasswing-river-moth",
    name: "Glasswing River Moth",
    motif: "moth",
    subject: "A fictional moth with translucent teal wings resting above river reeds at dawn",
    styleRules: STYLE,
    required: ["single moth", "translucent wings", "river reeds", "dawn light"],
    forbidden: ["text", "people", "second insect", "dark horror mood"],
    palette: ["#1d5c52", "#7fb8a4", "#e8d9a0", "#2e7d8c"],
    composition: "Subject centred, wings fully inside frame, reeds along the lower third",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Chapter opener plate",
  },
  {
    briefKey: "paperbark-lantern-plant",
    name: "Paperbark Lantern Plant",
    motif: "lantern-plant",
    subject: "A fictional paperbark shrub with warm glowing lantern-shaped seed pods",
    styleRules: STYLE,
    required: ["single shrub", "glowing lantern pods", "papery bark trunk"],
    forbidden: ["text", "people", "buildings", "fire or flames"],
    palette: ["#5c4a2e", "#c07a1e", "#8aa86b", "#f0e3c0"],
    composition: "Shrub centred, pods evenly spaced, ground line in lower quarter",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "sailfin-mudskipper",
    name: "Sailfin Mudskipper",
    motif: "mudskipper",
    subject: "A fictional mudskipper fish with a tall sail-like dorsal fin on a mud bank",
    styleRules: STYLE,
    required: ["single mudskipper", "raised sail fin", "wet mud bank", "eye stalks"],
    forbidden: ["text", "people", "second fish", "open ocean"],
    palette: ["#6b543a", "#a8b56b", "#3e6b6f", "#e5d7b8"],
    composition: "Profile view, subject centred, mud bank across the bottom",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "speckled-bank-frog",
    name: "Speckled Bank Frog",
    motif: "frog",
    subject: "A fictional speckled green frog sitting on a smooth river stone",
    styleRules: STYLE,
    required: ["single frog", "speckled back", "river stone", "four legs only"],
    forbidden: ["text", "people", "extra limbs", "second frog"],
    palette: ["#3f7d4e", "#9fc46b", "#2e5c6b", "#e9e4c8"],
    composition: "Three-quarter view, subject centred on stone, water behind",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "reed-kinglet",
    name: "Reed Kinglet",
    motif: "bird",
    subject: "A fictional small river bird with a rust-red crest perched on a reed stem",
    styleRules: STYLE,
    required: ["single bird", "rust-red crest", "reed perch", "calm water"],
    forbidden: ["text", "people", "second bird", "cage or wires"],
    palette: ["#b14a32", "#2e6b7d", "#d9c9a3", "#5c7d5a"],
    composition: "Profile view, bird centred, reed diagonal from lower left",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Chapter opener plate",
  },
  {
    briefKey: "umbrella-fern",
    name: "Umbrella Fern",
    motif: "fern",
    subject: "A fictional fern whose fronds arc outward like an open umbrella over the bank",
    styleRules: STYLE,
    required: ["single fern clump", "arching fronds", "shaded bank"],
    forbidden: ["text", "people", "flowers", "buildings"],
    palette: ["#2e5c3e", "#6ba86b", "#c9d9a3", "#4a6b5c"],
    composition: "Fronds fill upper two thirds, trunk base centred",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Habitat illustration",
  },
  {
    briefKey: "ribbon-eel",
    name: "Ribbon Eel",
    motif: "eel",
    subject: "A fictional slender eel with a ribbon-like fin curling through clear river water",
    styleRules: STYLE,
    required: ["single eel", "ribbon fin", "clear water", "river stones"],
    forbidden: ["text", "people", "second eel", "deep-sea darkness"],
    palette: ["#2e7d8c", "#7fc4b8", "#e8d9a0", "#1d4a52"],
    composition: "S-curve body across frame, head upper right",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "spiral-river-snail",
    name: "Spiral River Snail",
    motif: "snail",
    subject: "A fictional freshwater snail with a banded spiral shell on a lily stem",
    styleRules: STYLE,
    required: ["single snail", "banded spiral shell", "two eye stalks"],
    forbidden: ["text", "people", "second snail", "garden setting"],
    palette: ["#8c5a2e", "#d9a85c", "#5c8c6b", "#e5ddc0"],
    composition: "Profile view, shell centred, stem vertical at right",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "jewel-bank-beetle",
    name: "Jewel Bank Beetle",
    motif: "beetle",
    subject: "A fictional iridescent beetle with a jewel-green shell on riverbank leaf litter",
    styleRules: STYLE,
    required: ["single beetle", "six legs", "split wing cases", "leaf litter"],
    forbidden: ["text", "people", "extra legs", "second beetle"],
    palette: ["#1d6b52", "#3fae8c", "#c9a83e", "#4a3e2e"],
    composition: "Top-down view, beetle centred, leaf litter at edges",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Species entry illustration",
  },
  {
    briefKey: "moon-lily",
    name: "Moon Lily",
    motif: "lily",
    subject: "A fictional pale water lily opening at dusk on still river water",
    styleRules: STYLE,
    required: ["single open lily", "lily pad", "still water rings"],
    forbidden: ["text", "people", "second flower", "daylight glare"],
    palette: ["#e8e0f0", "#b8a8d9", "#2e5c6b", "#7fb8a4"],
    composition: "Flower centred slightly above middle, pad below, rings around",
    aspectRatio: "4:3",
    promptTemplate:
      "Field-guide plate of {subject}, palette {palette}, {composition}, flat gouache illustration",
    intendedUse: "Back-cover plate",
  },
];

// Deliberate flaws, rotated per brief so every QA check is demonstrable.
// "extra-appendages" is intentionally NOT caught by deterministic checks —
// a human reviewer has to catch it. That is the point of the demo.
const FLAW_ROTATION: string[][] = [
  ["none", "off-palette", "duplicate", "text-artefact"],
  ["none", "too-dark", "none", "wrong-aspect"],
  ["none", "off-centre", "duplicate", "near-blank"],
  ["none", "extra-appendages", "off-palette", "none"],
  ["none", "off-palette", "none", "too-dark"],
  ["none", "near-blank", "wrong-aspect", "none"],
  ["none", "duplicate", "off-centre", "text-artefact"],
  ["none", "none", "off-palette", "extra-appendages"],
  ["none", "extra-appendages", "none", "off-palette"],
  ["none", "too-dark", "none", "duplicate"],
];

export function hashString(input: string): string {
  // Deterministic 32-hex-char content hash (FNV-1a lanes with a murmur-style
  // finalizer). Demo provenance only — a hash of the seeded asset record.
  let out = "";
  for (let lane = 0; lane < 4; lane++) {
    let h = (0x811c9dc5 ^ Math.imul(lane + 1, 0x9e3779b1)) >>> 0;
    const s = `${input}#${lane}`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
      h = ((h << 13) | (h >>> 19)) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    out += (h >>> 0).toString(16).padStart(8, "0");
  }
  return out;
}

function phashFor(seed: number): string {
  return hashString(`phash:${seed}`).slice(0, 16);
}

function flipBits(hex: string, positions: number[]): string {
  const bits = hex
    .split("")
    .map((c) => parseInt(c, 16).toString(2).padStart(4, "0"))
    .join("")
    .split("");
  for (const p of positions) {
    const i = p % bits.length;
    bits[i] = bits[i] === "1" ? "0" : "1";
  }
  let out = "";
  for (let i = 0; i < bits.length; i += 4) {
    out += parseInt(bits.slice(i, i + 4).join(""), 2).toString(16);
  }
  return out;
}

export function hammingDistance(a: string, b: string): number {
  let d = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    let x = parseInt(a[i] ?? "0", 16) ^ parseInt(b[i] ?? "0", 16);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function paletteDistance(dominant: string[], palette: string[]): number {
  if (dominant.length === 0 || palette.length === 0) return 999;
  let total = 0;
  for (const c of dominant) {
    const [r, g, b] = hexToRgb(c);
    let best = Infinity;
    for (const p of palette) {
      const [pr, pg, pb] = hexToRgb(p);
      const d = Math.sqrt((r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2);
      if (d < best) best = d;
    }
    total += best;
  }
  return Math.round((total / dominant.length) * 10) / 10;
}

function artParamsFor(brief: BriefSeed, flaw: string, variantIndex: number): ArtParams {
  const [p0 = "#2e5c52", p1 = "#7fb8a4", p2 = "#e8d9a0", p3 = "#2e7d8c"] = brief.palette;
  const base: ArtParams = {
    bg: "#eef3e4",
    bg2: p1,
    primary: p0,
    secondary: p1,
    accent: p2,
    ground: p3,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    flip: variantIndex % 2 === 1,
    extraAppendages: false,
    textArtefact: false,
    darkOverlay: 0,
    blank: false,
  };
  switch (flaw) {
    case "off-palette":
      return {
        ...base,
        bg: "#f6e3f0",
        bg2: "#e85ca8",
        primary: "#c2188c",
        secondary: "#ff8c1a",
        accent: "#ffe600",
        ground: "#7a1fa2",
      };
    case "too-dark":
      return { ...base, darkOverlay: 0.62 };
    case "near-blank":
      return { ...base, blank: true, scale: 0.35, bg: "#f2f2ee", bg2: "#e4e4dc" };
    case "off-centre":
      return { ...base, offsetX: 118, offsetY: -34, scale: 0.92 };
    case "text-artefact":
      return { ...base, textArtefact: true };
    case "extra-appendages":
      return { ...base, extraAppendages: true };
    default:
      return base;
  }
}

function dominantColorsFor(brief: BriefSeed, flaw: string): string[] {
  if (flaw === "off-palette") return ["#c2188c", "#ff8c1a", "#ffe600", "#7a1fa2"];
  if (flaw === "near-blank") return ["#f2f2ee", "#e4e4dc", "#d8d8d0"];
  return [...brief.palette];
}

export function buildSeedAssets(): AssetSeed[] {
  const assets: AssetSeed[] = [];
  BRIEFS.forEach((brief, briefIndex) => {
    const flaws = FLAW_ROTATION[briefIndex] ?? ["none", "none", "none", "none"];
    flaws.forEach((flaw, variantIndex) => {
      const seed = 4100 + briefIndex * 100 + variantIndex * 7 + 3;
      const variantLabel = ["A", "B", "C", "D"][variantIndex] ?? `${variantIndex + 1}`;
      const isDuplicate = flaw === "duplicate";
      const params = artParamsFor(brief, isDuplicate ? "none" : flaw, isDuplicate ? 0 : variantIndex);
      const width = flaw === "wrong-aspect" ? 1024 : 1200;
      const height = flaw === "wrong-aspect" ? 1024 : 900;
      const brightness =
        flaw === "too-dark" ? 31 : flaw === "near-blank" ? 238 : 128 + ((seed * 13) % 40);
      const blankScore = flaw === "near-blank" ? 93 : 22 + ((seed * 7) % 18);
      const promptText = brief.promptTemplate
        .replace("{subject}", brief.subject.toLowerCase())
        .replace("{palette}", brief.palette.join(", "))
        .replace("{composition}", brief.composition.toLowerCase());
      assets.push({
        briefKey: brief.briefKey,
        briefVersion: 1,
        batchLabel: "Batch 1",
        variantLabel,
        motif: brief.motif,
        flaw,
        seed,
        promptText,
        negativePrompt: NEGATIVE_PROMPT,
        provider: PROVIDER_LABEL,
        width,
        height,
        dominantColors: dominantColorsFor(brief, flaw),
        brightness,
        blankScore,
        phash: isDuplicate
          ? flipBits(phashFor(4100 + briefIndex * 100 + 3), [5, 41])
          : phashFor(seed),
        contentHash: hashString(
          `${brief.briefKey}:${variantLabel}:${seed}:${JSON.stringify(params)}`,
        ),
        status: "unreviewed",
        parentAssetId: null,
        artParams: params,
      });
    });
  });
  return assets;
}

/** A clean revision child for an asset sent back for revision. */
export function buildRevisionAsset(
  parent: {
    briefKey: string;
    briefVersion: number;
    motif: string;
    seed: number;
    promptText: string;
    variantLabel: string;
  },
  brief: BriefSeed,
  reasonTags: string[],
): AssetSeed {
  const seed = parent.seed + 1000;
  const params = artParamsFor(brief, "none", 0);
  return {
    briefKey: parent.briefKey,
    briefVersion: parent.briefVersion,
    batchLabel: "Revision",
    variantLabel: `${parent.variantLabel}′`,
    motif: parent.motif,
    flaw: "none",
    seed,
    promptText: `${parent.promptText} — revised after review (${reasonTags.join(", ") || "reviewer notes"})`,
    negativePrompt: NEGATIVE_PROMPT,
    provider: PROVIDER_LABEL,
    width: 1200,
    height: 900,
    dominantColors: [...brief.palette],
    brightness: 142,
    blankScore: 28,
    phash: phashFor(seed),
    contentHash: hashString(`${parent.briefKey}:revision:${seed}`),
    status: "unreviewed",
    parentAssetId: null, // set by caller once parent id is known
    artParams: params,
  };
}

export function runQaChecks(
  asset: AssetSeed,
  brief: BriefSeed,
  siblings: AssetSeed[],
): CheckSeed[] {
  const checks: CheckSeed[] = [];

  const ratio = asset.width / asset.height;
  const [aw = 4, ah = 3] = brief.aspectRatio.split(":").map(Number);
  const expected = aw / ah;
  const aspectOk = Math.abs(ratio - expected) < 0.02 && Math.max(asset.width, asset.height) >= 1024;
  checks.push({
    checkName: "Dimensions & aspect",
    result: aspectOk ? "pass" : "flag",
    measured: `${asset.width}×${asset.height} (${ratio.toFixed(2)}:1)`,
    threshold: `${brief.aspectRatio}, long edge ≥ 1024px`,
    detail: aspectOk
      ? "Matches the brief aspect ratio."
      : `Brief asks for ${brief.aspectRatio}; this candidate would need cropping or regeneration.`,
  });

  const dist = paletteDistance(asset.dominantColors, brief.palette);
  checks.push({
    checkName: "Palette vs brief",
    result: dist <= 60 ? "pass" : "flag",
    measured: `mean Δ ${dist} to nearest brief colour`,
    threshold: "Δ ≤ 60",
    detail:
      dist <= 60
        ? "Dominant colours sit inside the brief palette."
        : "Dominant colours drift well outside the brief palette — series consistency risk.",
  });

  // Compare only against earlier siblings: the first occurrence is the
  // original, the later near-copy is the one that gets flagged.
  let nearest = 64;
  for (const sib of siblings) {
    if (
      sib.seed === asset.seed &&
      sib.variantLabel === asset.variantLabel &&
      sib.batchLabel === asset.batchLabel
    ) {
      break;
    }
    const d = hammingDistance(asset.phash, sib.phash);
    if (d < nearest) nearest = d;
  }
  checks.push({
    checkName: "Near-duplicate hash",
    result: nearest > 6 ? "pass" : "flag",
    measured: `nearest sibling ${nearest} bits away (of 64)`,
    threshold: "> 6 bits",
    detail:
      nearest > 6
        ? nearest === 64
        ? "First candidate in its batch — nothing earlier to duplicate."
        : "Distinct from every earlier sibling in the batch."
        : "Perceptual hash is almost identical to a sibling — likely the same image twice.",
  });

  const brightOk = asset.brightness >= 45 && asset.brightness <= 215;
  checks.push({
    checkName: "Brightness",
    result: brightOk ? "pass" : "flag",
    measured: `mean luminance ${asset.brightness}/255`,
    threshold: "45–215",
    detail: brightOk
      ? "Exposure is in a printable range."
      : asset.brightness < 45
        ? "Far too dark for print — subject detail would be lost."
        : "Blown out — almost no tonal information.",
  });

  checks.push({
    checkName: "Blank / ink coverage",
    result: asset.blankScore < 85 ? "pass" : "flag",
    measured: `${asset.blankScore}% near-empty pixels`,
    threshold: "< 85%",
    detail:
      asset.blankScore < 85
        ? "Subject occupies a healthy share of the frame."
        : "Frame is nearly empty — generation likely failed or subject is missing.",
  });

  const offsetPct = Math.round((Math.abs(asset.artParams.offsetX) / 400) * 100);
  checks.push({
    checkName: "Composition offset",
    result: offsetPct <= 18 ? "pass" : "flag",
    measured: `subject centre ${offsetPct}% off frame centre`,
    threshold: "≤ 18%",
    detail:
      offsetPct <= 18
        ? "Subject sits where the brief composition rule expects."
        : "Subject is pushed toward the frame edge, against the composition rule.",
  });

  return checks;
}
