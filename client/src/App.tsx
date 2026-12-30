import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();
import { artworkSvg } from "./artwork";

type State = ApiResponse<typeof api, "getState">;
type Asset = State["assets"][number];
type Brief = State["briefs"][number];
type Status = Asset["status"];
type View = "queue" | "briefs" | "compare" | "export";

const REASON_TAGS = [
  "composition",
  "palette",
  "anatomy",
  "text artefact",
  "off-brief",
  "duplicate",
  "other",
];

const STATUS_LABEL: Record<Status, string> = {
  unreviewed: "In review queue",
  approved: "Approved",
  revision: "Revision requested",
  rejected: "Rejected",
  archived: "Archived",
};

const STATUS_CLASS: Record<Status, string> = {
  unreviewed: "bg-[var(--surface-alt)] text-[var(--text)]",
  approved: "bg-[var(--good)] text-white",
  revision: "bg-[var(--accent)] text-[var(--on-accent)]",
  rejected: "bg-[var(--bad)] text-white",
  archived: "bg-[var(--dim)] text-white",
};

// --- tiny stored-ZIP writer (no compression) for the export bundle ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = (CRC_TABLE[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files: Array<{ name: string; text: string }>): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = encoder.encode(file.text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], {
    type: "application/zip",
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function latestBriefs(briefs: Brief[]): Brief[] {
  const byKey = new Map<string, Brief>();
  for (const b of briefs) {
    const current = byKey.get(b.briefKey);
    if (!current || b.version > current.version) byKey.set(b.briefKey, b);
  }
  return [...byKey.values()];
}

function flagCount(asset: Asset): number {
  return asset.checks.filter((c) => c.result === "flag").length;
}

export function App() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["proofsheet-state"], queryFn: () => api.getState({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["proofsheet-state"] });

  const [view, setView] = useState<View>("queue");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [briefFilter, setBriefFilter] = useState<string>("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [reasonTags, setReasonTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [reviewer, setReviewer] = useState("Mo");
  const [notice, setNotice] = useState("");
  const [zoom, setZoom] = useState(1);
  const [resetArmed, setResetArmed] = useState(false);
  const [lastExport, setLastExport] = useState<{ count: number; hash: string } | null>(null);

  const review = useMutation({
    mutationFn: (args: {
      assetId: number;
      decision: "approved" | "revision" | "rejected";
    }) =>
      api.reviewAsset({
        assetId: args.assetId,
        decision: args.decision,
        reasonTags,
        note,
        reviewer: reviewer.trim() || "Mo",
      }),
    onSuccess: (result) => {
      setReasonTags([]);
      setNote("");
      setNotice(
        result.status === "approved"
          ? "Approved by human review. It is now eligible for export."
          : result.status === "revision"
            ? "Revision requested — a clean revision candidate was added to the queue, linked to its parent."
            : "Rejected with reason recorded in the provenance history.",
      );
    },
    onError: (error) => setNotice(`Review failed: ${error.message}`),
    onSettled: invalidate,
  });

  const pickWinner = useMutation({
    mutationFn: (winnerId: number) =>
      api.pickWinner({
        winnerId,
        otherIds: compareIds.filter((id) => id !== winnerId),
        reviewer: reviewer.trim() || "Mo",
      }),
    onSuccess: () => {
      setNotice("Winner approved; the other compared variants were archived with the reason recorded.");
      setCompareIds([]);
      setView("queue");
    },
    onError: (error) => setNotice(`Pick winner failed: ${error.message}`),
    onSettled: invalidate,
  });

  const reset = useMutation({
    mutationFn: () => api.resetDemo({}),
    onSuccess: () => {
      setNotice("Demo reset to its seeded starting point.");
      setSelectedId(null);
      setCompareIds([]);
      setResetArmed(false);
      setLastExport(null);
    },
    onError: (error) => setNotice(`Reset failed: ${error.message}`),
    onSettled: invalidate,
  });

  const exportBundle = useMutation({
    mutationFn: async (kind: "zip" | "manifest" | "csv") => {
      const result = await api.exportApproved({});
      return { kind, result };
    },
    onSuccess: ({ kind, result }) => {
      setLastExport({ count: result.count, hash: result.manifestHash });
      if (kind === "manifest") {
        downloadBlob(new Blob([result.manifestJson], { type: "application/json" }), "manifest.json");
      } else if (kind === "csv") {
        downloadBlob(new Blob([result.summaryCsv], { type: "text/csv" }), "summary.csv");
      } else {
        const assets = state.data?.assets ?? [];
        const briefs = state.data?.briefs ?? [];
        const files = [
          { name: "manifest.json", text: result.manifestJson },
          { name: "summary.csv", text: result.summaryCsv },
          ...result.files.map((f) => {
            const asset = assets.find((a) => a.id === f.assetId);
            const brief = briefs.find((b) => b.briefKey === asset?.briefKey);
            return {
              name: f.filename,
              text: asset
                ? artworkSvg(asset, `${brief?.name ?? asset.briefKey} variant ${asset.variantLabel}`)
                : "",
            };
          }),
        ];
        downloadBlob(buildZip(files), "proofsheet-approved-export.zip");
      }
      setNotice(`Exported ${result.count} approved asset${result.count === 1 ? "" : "s"} with provenance manifest.`);
    },
    onError: (error) => setNotice(`Export failed: ${error.message}`),
    onSettled: invalidate,
  });

  const data = state.data;
  const briefs = useMemo(() => (data ? latestBriefs(data.briefs) : []), [data]);
  const briefName = (key: string) => briefs.find((b) => b.briefKey === key)?.name ?? key;

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.assets.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (briefFilter !== "all" && a.briefKey !== briefFilter) return false;
      if (flaggedOnly && flagCount(a) === 0) return false;
      return true;
    });
  }, [data, statusFilter, briefFilter, flaggedOnly]);

  const selected =
    data?.assets.find((a) => a.id === selectedId) ??
    filtered.find((a) => a.status === "unreviewed" && flagCount(a) > 0) ??
    filtered[0] ??
    null;

  const stats = useMemo(() => {
    const assets = data?.assets ?? [];
    const reviewed = assets.filter((a) => a.status !== "unreviewed").length;
    const approved = assets.filter((a) => a.status === "approved").length;
    const flaggedWaiting = assets.filter(
      (a) => a.status === "unreviewed" && flagCount(a) > 0,
    ).length;
    const tagCounts = new Map<string, number>();
    for (const a of assets) {
      for (const r of a.reviews) {
        if (r.decision === "approved") continue;
        for (const t of r.reasonTags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
      }
    }
    const topReasons = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    return {
      total: assets.length,
      reviewed,
      approved,
      flaggedWaiting,
      approvalRate: reviewed ? Math.round((approved / reviewed) * 100) : 0,
      topReasons,
    };
  }, [data]);

  // Keyboard-first review: A approve, V revision, X reject, J/K move.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (view !== "queue" || !selected) return;
      const key = event.key.toLowerCase();
      if (key === "a") review.mutate({ assetId: selected.id, decision: "approved" });
      else if (key === "v") review.mutate({ assetId: selected.id, decision: "revision" });
      else if (key === "x") review.mutate({ assetId: selected.id, decision: "rejected" });
      else if (key === "j" || key === "k") {
        const index = filtered.findIndex((a) => a.id === selected.id);
        const next = filtered[index + (key === "j" ? 1 : -1)];
        if (next) setSelectedId(next.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, selected, filtered, review]);

  const toggleCompare = (id: number) => {
    setCompareIds((current) => {
      if (current.includes(id)) return current.filter((c) => c !== id);
      if (current.length >= 4) {
        setNotice("Compare holds up to 4 variants — remove one first.");
        return current;
      }
      return [...current, id];
    });
  };

  if (state.isPending) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-4 py-16 text-center text-[var(--text)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <p className="font-specimen text-xl">Preparing the proof sheet…</p>
        <p className="mt-2 text-sm text-[var(--dim)]">Seeding the fictional Field Notes dataset.</p>
      </div>
    );
  }
  if (state.error || !data) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-4 py-16 text-center text-[var(--text)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <p className="font-specimen text-xl">The proof sheet could not be loaded.</p>
        <p className="mt-2 text-sm text-[var(--dim)]">{state.error?.message}</p>
        <button
          type="button"
          onClick={() => state.refetch()}
          className="mt-4 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 font-medium text-[var(--on-accent)]"
        >
          Try again
        </button>
      </div>
    );
  }

  const compareAssets = compareIds
    .map((id) => data.assets.find((a) => a.id === id))
    .filter((a): a is Asset => Boolean(a));
  const approvedAssets = data.assets.filter((a) => a.status === "approved");

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto max-w-6xl px-4 pb-10">
        {/* Masthead: the dataset, not the app name (the shell shows that). */}
        <header className="border-b-2 border-[var(--text)] pb-4 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-provenance text-xs uppercase tracking-widest text-[var(--dim)]">
                Demo dataset · fictional field guide · no client material
              </p>
              <h1 className="font-specimen mt-1 text-3xl leading-tight sm:text-4xl">
                Field Notes: Brisbane Riverbank
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--dim)]">
                Human-in-the-loop AI image QA on invented species. Deterministic checks flag
                candidates and explain themselves — <strong className="text-[var(--text)]">automation
                never approves; a human does.</strong> Seeded demo assets only: no live generation,
                no vision-model scoring.
              </p>
            </div>
            <label className="text-sm">
              <span className="mb-1 block text-[var(--dim)]">Reviewer</span>
              <input
                {...FIELDS.reviewAsset.reviewer}
                aria-label="Reviewer name"
                value={reviewer}
                onChange={(e) => setReviewer(e.target.value)}
                className="w-36 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              />
            </label>
          </div>

          {/* Progress header */}
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["Reviewed", `${stats.reviewed} / ${stats.total}`],
              ["Approved", `${stats.approved}`],
              ["Approval rate", `${stats.approvalRate}% of reviewed`],
              ["Flagged & waiting", `${stats.flaggedWaiting}`],
              [
                "Top rejection reasons",
                stats.topReasons.length
                  ? stats.topReasons.map(([t, n]) => `${t} ×${n}`).join(", ")
                  : "none yet",
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              >
                <dt className="text-xs uppercase tracking-wide text-[var(--dim)]">{label}</dt>
                <dd className="font-specimen mt-0.5 text-lg leading-snug">{value}</dd>
              </div>
            ))}
          </dl>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]"
            role="progressbar"
            aria-label="Review progress"
            aria-valuenow={stats.reviewed}
            aria-valuemin={0}
            aria-valuemax={stats.total}
          >
            <div
              className="h-full bg-[var(--accent)] transition-all"
              style={{ width: `${stats.total ? (stats.reviewed / stats.total) * 100 : 0}%` }}
            />
          </div>
        </header>

        {/* View tabs + reset */}
        <nav aria-label="Proofsheet views" className="mt-4 flex flex-wrap items-center gap-2">
          {(
            [
              ["queue", "Review queue"],
              ["briefs", `Briefs (${briefs.length})`],
              ["compare", `Compare (${compareIds.length}/4)`],
              ["export", `Export approved (${approvedAssets.length})`],
            ] as Array<[View, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                view === key
                  ? "bg-[var(--text)] text-[var(--bg)]"
                  : "border border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              {label}
            </button>
          ))}
          <span className="flex-1" />
          {resetArmed ? (
            <>
              <span className="text-sm text-[var(--dim)]">Reset all demo decisions?</span>
              <button
                type="button"
                onClick={() => reset.mutate()}
                disabled={reset.isPending}
                className="rounded-full bg-[var(--bad)] px-4 py-2 text-sm font-medium text-white"
              >
                Yes, reset demo
              </button>
              <button
                type="button"
                onClick={() => setResetArmed(false)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm"
              >
                Keep my reviews
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setResetArmed(true)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm"
            >
              Reset demo
            </button>
          )}
        </nav>

        {notice && (
          <p
            role="status"
            className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm"
          >
            {notice}
          </p>
        )}

        {view === "queue" && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <label className="text-sm">
                <span className="sr-only">Filter by status</span>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "all" | Status)}
                  className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                >
                  <option value="all">All statuses</option>
                  {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="sr-only">Filter by brief</span>
                <select
                  aria-label="Filter by brief"
                  value={briefFilter}
                  onChange={(e) => setBriefFilter(e.target.value)}
                  className="max-w-56 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                >
                  <option value="all">All briefs</option>
                  {briefs.map((b) => (
                    <option key={b.briefKey} value={b.briefKey}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-h-9 items-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={flaggedOnly}
                  onChange={(e) => setFlaggedOnly(e.target.checked)}
                  className="h-5 w-5"
                />
                QA-flagged only
              </label>
              <p className="text-sm text-[var(--dim)]">
                {filtered.length} candidate{filtered.length === 1 ? "" : "s"} · keys:{" "}
                <kbd className="font-provenance">A</kbd> approve ·{" "}
                <kbd className="font-provenance">V</kbd> revise ·{" "}
                <kbd className="font-provenance">X</kbd> reject ·{" "}
                <kbd className="font-provenance">J/K</kbd> move
              </p>
            </div>

            <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_400px]">
              <section aria-label="Candidate plates" className="grid content-start gap-4 sm:grid-cols-2">
                {filtered.length === 0 && (
                  <p className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--dim)] sm:col-span-2">
                    No candidates match these filters. Loosen a filter to keep reviewing.
                  </p>
                )}
                {filtered.map((asset) => (
                  <article
                    key={asset.id}
                    className={`overflow-hidden rounded-[var(--radius)] border bg-[var(--surface)] ${
                      selected?.id === asset.id
                        ? "border-[var(--accent)] shadow-[0_0_0_2px_var(--accent)]"
                        : "border-[var(--border)]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`Inspect ${briefName(asset.briefKey)} variant ${asset.variantLabel}`}
                      onClick={() => setSelectedId(asset.id)}
                      className="block w-full text-left"
                    >
                      <span
                        className="block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                        dangerouslySetInnerHTML={{
                          __html: artworkSvg(
                            asset,
                            `${briefName(asset.briefKey)} variant ${asset.variantLabel} — seeded demo illustration`,
                          ),
                        }}
                      />
                      <span className="block px-3 pb-1 pt-2">
                        <span className="font-specimen text-base leading-snug">
                          {briefName(asset.briefKey)}{" "}
                          <span className="text-[var(--dim)]">· variant {asset.variantLabel}</span>
                        </span>
                        <span className="font-provenance block text-xs text-[var(--dim)]">
                          {asset.batchLabel} · brief v{asset.briefVersion} · seed {asset.seed}
                          {asset.parentAssetId ? ` · revision of #${asset.parentAssetId}` : ""}
                        </span>
                      </span>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[asset.status]}`}
                      >
                        {STATUS_LABEL[asset.status]}
                      </span>
                      {asset.checks
                        .filter((c) => c.result === "flag")
                        .map((c) => (
                          <span
                            key={c.id}
                            className="rounded-full border border-[var(--accent)] px-2 py-0.5 text-xs text-[var(--accent)]"
                          >
                            ⚑ {c.checkName}
                          </span>
                        ))}
                      {flagCount(asset) === 0 && (
                        <span className="rounded-full border border-[var(--good)] px-2 py-0.5 text-xs text-[var(--good)]">
                          ✓ all QA checks pass
                        </span>
                      )}
                      <label className="ml-auto flex min-h-9 items-center gap-1.5 text-sm">
                        <input
                          type="checkbox"
                          aria-label={`Add ${briefName(asset.briefKey)} variant ${asset.variantLabel} to comparison`}
                          checked={compareIds.includes(asset.id)}
                          onChange={() => toggleCompare(asset.id)}
                          className="h-5 w-5"
                        />
                        Compare
                      </label>
                    </div>
                  </article>
                ))}
              </section>

              {selected && (
                <AssetDetail
                  asset={selected}
                  briefName={briefName(selected.briefKey)}
                  reasonTags={reasonTags}
                  setReasonTags={setReasonTags}
                  note={note}
                  setNote={setNote}
                  busy={review.isPending}
                  onReview={(decision) => review.mutate({ assetId: selected.id, decision })}
                  inCompare={compareIds.includes(selected.id)}
                  onToggleCompare={() => toggleCompare(selected.id)}
                  parentLabel={
                    selected.parentAssetId
                      ? (() => {
                          const parent = data.assets.find((a) => a.id === selected.parentAssetId);
                          return parent
                            ? `${briefName(parent.briefKey)} variant ${parent.variantLabel} (#${parent.id})`
                            : `#${selected.parentAssetId}`;
                        })()
                      : null
                  }
                />
              )}
            </div>
          </>
        )}

        {view === "briefs" && (
          <BriefsView
            briefs={data.briefs}
            latest={briefs}
            onSaved={(name, version) => {
              setNotice(`Saved ${name} as brief version ${version}. Earlier versions are untouched.`);
              invalidate();
            }}
            onError={(message) => setNotice(`Could not save brief version: ${message}`)}
          />
        )}

        {view === "compare" && (
          <section aria-label="Variant comparison" className="mt-4">
            {compareAssets.length < 2 ? (
              <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center">
                <p className="font-specimen text-lg">Pick 2–4 variants to compare side by side.</p>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Tick “Compare” on candidate plates in the review queue — variants from the same
                  brief make the sharpest comparison. {compareAssets.length} selected so far.
                </p>
                <button
                  type="button"
                  onClick={() => setView("queue")}
                  className="mt-4 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--on-accent)]"
                >
                  Back to review queue
                </button>
              </div>
            ) : (
              <>
                <label className="flex flex-wrap items-center gap-3 text-sm">
                  Synchronised zoom
                  <input
                    type="range"
                    aria-label="Synchronised zoom"
                    min={1}
                    max={2.2}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-48"
                  />
                  <span className="font-provenance">{zoom.toFixed(1)}×</span>
                </label>
                <div
                  className={`mt-4 grid gap-4 ${compareAssets.length > 2 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-2"}`}
                >
                  {compareAssets.map((asset) => (
                    <article
                      key={asset.id}
                      className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]"
                    >
                      <div className="overflow-hidden">
                        <div
                          className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                          style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                          dangerouslySetInnerHTML={{
                            __html: artworkSvg(
                              asset,
                              `${briefName(asset.briefKey)} variant ${asset.variantLabel}`,
                            ),
                          }}
                        />
                      </div>
                      <div className="px-3 py-3">
                        <h3 className="font-specimen text-base">
                          {briefName(asset.briefKey)} · variant {asset.variantLabel}
                        </h3>
                        <p className="font-provenance mt-1 text-xs text-[var(--dim)]">
                          seed {asset.seed} · brief v{asset.briefVersion} · {STATUS_LABEL[asset.status]}
                        </p>
                        <p className="mt-2 text-sm">
                          {flagCount(asset) === 0
                            ? "✓ All QA checks pass"
                            : `⚑ ${asset.checks
                                .filter((c) => c.result === "flag")
                                .map((c) => c.checkName)
                                .join(", ")}`}
                        </p>
                        {asset.reviews.length > 0 && (
                          <p className="mt-1 text-sm text-[var(--dim)]">
                            Last note: {asset.reviews[asset.reviews.length - 1]?.note || "—"}
                          </p>
                        )}
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            disabled={pickWinner.isPending}
                            onClick={() => pickWinner.mutate(asset.id)}
                            className="rounded-full bg-[var(--good)] px-4 py-2 text-sm font-medium text-white"
                          >
                            Pick winner
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove variant ${asset.variantLabel} from comparison`}
                            onClick={() => toggleCompare(asset.id)}
                            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                <p className="mt-3 text-sm text-[var(--dim)]">
                  Picking a winner approves it (human decision) and archives the rest with the
                  reason recorded — nothing is silently deleted.
                </p>
              </>
            )}
          </section>
        )}

        {view === "export" && (
          <section aria-label="Export approved set" className="mt-4">
            <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-4">
              <h2 className="font-specimen text-xl">Approved-only export</h2>
              <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
                Only human-approved candidates can leave the studio. The ZIP carries the approved
                plates as SVG plus <span className="font-provenance">manifest.json</span> (full
                provenance: brief version, prompt, seed, QA results, decisions, content hash) and{" "}
                <span className="font-provenance">summary.csv</span> for spreadsheet review.
              </p>
              {approvedAssets.length === 0 ? (
                <p className="mt-4 text-sm">
                  Nothing is approved yet, so export is blocked. Approve a candidate in the review
                  queue first.
                </p>
              ) : (
                <>
                  <ul className="font-provenance mt-4 space-y-1 text-sm">
                    {approvedAssets.map((a) => (
                      <li key={a.id}>
                        field-notes_{a.briefKey}_v{a.briefVersion}_{a.variantLabel.replace("′", "-rev")}
                        .svg <span className="text-[var(--dim)]">· hash {a.contentHash.slice(0, 12)}…</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={exportBundle.isPending}
                      onClick={() => exportBundle.mutate("zip")}
                      className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)]"
                    >
                      Download ZIP ({approvedAssets.length} plates + manifest + CSV)
                    </button>
                    <button
                      type="button"
                      disabled={exportBundle.isPending}
                      onClick={() => exportBundle.mutate("manifest")}
                      className="rounded-full border border-[var(--border)] px-5 py-2.5"
                    >
                      manifest.json only
                    </button>
                    <button
                      type="button"
                      disabled={exportBundle.isPending}
                      onClick={() => exportBundle.mutate("csv")}
                      className="rounded-full border border-[var(--border)] px-5 py-2.5"
                    >
                      summary.csv only
                    </button>
                  </div>
                </>
              )}
              {lastExport && (
                <p className="font-provenance mt-3 text-xs text-[var(--dim)]">
                  Last export: {lastExport.count} assets · manifest hash {lastExport.hash.slice(0, 16)}…
                </p>
              )}
              {data.exports.length > 0 && (
                <p className="mt-1 text-sm text-[var(--dim)]">
                  {data.exports.length} export{data.exports.length === 1 ? "" : "s"} recorded in
                  the audit trail.
                </p>
              )}
            </div>
          </section>
        )}

        <footer className="mt-10 border-t border-[var(--border)] pt-4 text-sm text-[var(--dim)]">
          <p>
            <strong className="text-[var(--text)]">What this proves:</strong> human-in-the-loop AI
            image workflow design — versioned briefs, deterministic QA with measured values and
            thresholds, a keyboard-first review queue, variant comparison, lineage and
            provenance-carrying export.
          </p>
          <p className="mt-1">
            <strong className="text-[var(--text)]">What it does not claim:</strong> any client
            project detail (the dataset is fictional and original), model training, production
            scale, or that automated checks replace human judgement — one seeded candidate passes
            every check with the wrong number of legs, on purpose.
          </p>
        </footer>
      </main>
    </div>
  );
}

function AssetDetail(props: {
  asset: Asset;
  briefName: string;
  reasonTags: string[];
  setReasonTags: (tags: string[]) => void;
  note: string;
  setNote: (note: string) => void;
  busy: boolean;
  onReview: (decision: "approved" | "revision" | "rejected") => void;
  inCompare: boolean;
  onToggleCompare: () => void;
  parentLabel: string | null;
}) {
  const { asset } = props;
  const toggleTag = (tag: string) =>
    props.setReasonTags(
      props.reasonTags.includes(tag)
        ? props.reasonTags.filter((t) => t !== tag)
        : [...props.reasonTags, tag],
    );

  return (
    <aside
      aria-label={`Detail for ${props.briefName} variant ${asset.variantLabel}`}
      className="h-fit rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] lg:sticky lg:top-4"
    >
      <div
        className="overflow-hidden rounded-t-[var(--radius)] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{
          __html: artworkSvg(asset, `${props.briefName} variant ${asset.variantLabel}`),
        }}
      />
      <div className="px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-specimen text-xl leading-snug">
            {props.briefName} · variant {asset.variantLabel}
          </h2>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[asset.status]}`}>
            {STATUS_LABEL[asset.status]}
          </span>
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Seeded demo asset — original SVG illustration, provider “{asset.provider}”.
          {props.parentLabel ? ` Revision of ${props.parentLabel}.` : ""}
        </p>

        <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide">Deterministic QA checks</h3>
        <ul className="mt-2 space-y-2">
          {asset.checks.map((c) => (
            <li key={c.id} className="rounded-[var(--radius)] bg-[var(--surface-alt)] px-3 py-2 text-sm">
              <span className={c.result === "flag" ? "font-semibold text-[var(--accent)]" : "text-[var(--good)]"}>
                {c.result === "flag" ? "⚑ FLAG" : "✓ pass"}
              </span>{" "}
              <strong>{c.checkName}</strong>
              <span className="font-provenance block text-xs text-[var(--dim)]">
                measured {c.measured} · threshold {c.threshold}
              </span>
              <span className="block text-[var(--dim)]">{c.detail}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[var(--dim)]">
          Checks flag and explain; they cannot approve. Anatomy and taste are the human's job.
        </p>

        <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide">Human review</h3>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Reason tags">
          {REASON_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={props.reasonTags.includes(tag)}
              onClick={() => toggleTag(tag)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                props.reasonTags.includes(tag)
                  ? "bg-[var(--text)] text-[var(--bg)]"
                  : "border border-[var(--border)]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Reviewer note</span>
          <textarea
            {...FIELDS.reviewAsset.note}
            aria-label="Reviewer note"
            value={props.note}
            onChange={(e) => props.setNote(e.target.value)}
            rows={2}
            placeholder="Why this decision? It lands in the provenance record."
            className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
          />
        </label>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={props.busy}
            onClick={() => props.onReview("approved")}
            className="rounded-[var(--radius)] bg-[var(--good)] px-2 py-2.5 font-medium text-white"
          >
            Approve (A)
          </button>
          <button
            type="button"
            disabled={props.busy}
            onClick={() => props.onReview("revision")}
            className="rounded-[var(--radius)] bg-[var(--accent)] px-2 py-2.5 font-medium text-[var(--on-accent)]"
          >
            Revise (V)
          </button>
          <button
            type="button"
            disabled={props.busy}
            onClick={() => props.onReview("rejected")}
            className="rounded-[var(--radius)] bg-[var(--bad)] px-2 py-2.5 font-medium text-white"
          >
            Reject (X)
          </button>
        </div>
        <button
          type="button"
          aria-pressed={props.inCompare}
          onClick={props.onToggleCompare}
          className="mt-2 w-full rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm"
        >
          {props.inCompare ? "Remove from comparison" : "Add to comparison (2–4 variants)"}
        </button>

        <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide">Provenance</h3>
        <dl className="font-provenance mt-2 space-y-1.5 break-words text-xs">
          {[
            ["asset", `#${asset.id} · ${asset.batchLabel} · variant ${asset.variantLabel}`],
            ["brief", `${asset.briefKey} v${asset.briefVersion}`],
            ["provider", asset.provider],
            ["seed", String(asset.seed)],
            ["dimensions", `${asset.width}×${asset.height}`],
            ["content hash", asset.contentHash],
            ["perceptual hash", asset.phash],
            ["parent asset", asset.parentAssetId ? `#${asset.parentAssetId}` : "none (original batch)"],
            ["prompt", asset.promptText],
            ["negative prompt", asset.negativePrompt],
          ].map(([label, value]) => (
            <div key={label} className="grid grid-cols-[110px_1fr] gap-2">
              <dt className="text-[var(--dim)]">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide">Decision history</h3>
        {asset.reviews.length === 0 ? (
          <p className="mt-1 text-sm text-[var(--dim)]">No human decision yet.</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {asset.reviews.map((r) => (
              <li key={r.id} className="border-l-2 border-[var(--border)] pl-3">
                <strong>{STATUS_LABEL[r.decision]}</strong> by {r.reviewer}
                {r.reasonTags.length > 0 && (
                  <span className="text-[var(--dim)]"> · {r.reasonTags.join(", ")}</span>
                )}
                {r.note && <span className="block text-[var(--dim)]">{r.note}</span>}
                <span className="font-provenance block text-xs text-[var(--dim)]">
                  {new Date(r.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

function BriefsView(props: {
  briefs: Brief[];
  latest: Brief[];
  onSaved: (name: string, version: number) => void;
  onError: (message: string) => void;
}) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const editing = props.latest.find((b) => b.briefKey === editingKey) ?? null;

  return (
    <section aria-label="Brief library" className="mt-4">
      <p className="max-w-2xl text-sm text-[var(--dim)]">
        Every candidate traces back to an exact brief version. Editing a brief creates a new
        version — history is never overwritten, so an approved plate stays reproducible.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {props.latest.map((brief) => {
          const versions = props.briefs
            .filter((b) => b.briefKey === brief.briefKey)
            .sort((a, b) => b.version - a.version);
          return (
            <article
              key={brief.briefKey}
              className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-4"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="font-specimen text-lg">{brief.name}</h3>
                <span className="font-provenance text-xs text-[var(--dim)]">
                  v{brief.version} · {brief.aspectRatio} · {brief.intendedUse}
                </span>
              </div>
              <p className="mt-1 text-sm">{brief.subject}</p>
              <div className="mt-2 flex items-center gap-1.5" aria-label={`Palette for ${brief.name}`}>
                {brief.palette.map((colour) => (
                  <span
                    key={colour}
                    title={colour}
                    className="h-6 w-6 rounded border border-[var(--border)]"
                    style={{ backgroundColor: colour }}
                  />
                ))}
                <span className="font-provenance ml-1 text-xs text-[var(--dim)]">
                  {brief.palette.join(" ")}
                </span>
              </div>
              <p className="mt-2 text-sm">
                <strong>Required:</strong> {brief.required.join(", ")}
              </p>
              <p className="text-sm">
                <strong>Forbidden:</strong> {brief.forbidden.join(", ")}
              </p>
              <p className="text-sm text-[var(--dim)]">{brief.composition}</p>
              <p className="font-provenance mt-2 break-words text-xs text-[var(--dim)]">
                {brief.promptTemplate}
              </p>
              <p className="mt-2 text-xs text-[var(--dim)]">
                Version history:{" "}
                {versions
                  .map((v) => `v${v.version} (${new Date(v.createdAt).toLocaleDateString()})`)
                  .join(" · ")}
              </p>
              <button
                type="button"
                onClick={() => setEditingKey(editingKey === brief.briefKey ? null : brief.briefKey)}
                className="mt-3 rounded-full border border-[var(--border)] px-4 py-2 text-sm"
              >
                {editingKey === brief.briefKey ? "Close editor" : "Create new version"}
              </button>
              {editing?.briefKey === brief.briefKey && (
                <BriefVersionForm
                  key={`${brief.briefKey}-${brief.version}`}
                  brief={brief}
                  onSaved={(version) => {
                    setEditingKey(null);
                    props.onSaved(brief.name, version);
                  }}
                  onError={props.onError}
                />
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function BriefVersionForm(props: {
  brief: Brief;
  onSaved: (version: number) => void;
  onError: (message: string) => void;
}) {
  const { brief } = props;
  const [subject, setSubject] = useState(brief.subject);
  const [styleRules, setStyleRules] = useState(brief.styleRules);
  const [required, setRequired] = useState(brief.required.join(", "));
  const [forbidden, setForbidden] = useState(brief.forbidden.join(", "));
  const [palette, setPalette] = useState(brief.palette.join(", "));
  const [composition, setComposition] = useState(brief.composition);
  const [aspectRatio, setAspectRatio] = useState(brief.aspectRatio);
  const [promptTemplate, setPromptTemplate] = useState(brief.promptTemplate);
  const [intendedUse, setIntendedUse] = useState(brief.intendedUse);
  const [formError, setFormError] = useState("");

  const save = useMutation({
    mutationFn: () => {
      const split = (value: string) =>
        value
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean);
      return api.createBriefVersion({
        briefKey: brief.briefKey,
        subject,
        styleRules,
        required: split(required),
        forbidden: split(forbidden),
        palette: split(palette),
        composition,
        aspectRatio,
        promptTemplate,
        intendedUse,
      });
    },
    onSuccess: (result) => props.onSaved(result.version),
    onError: (error) => {
      setFormError(error.message);
      props.onError(error.message);
    },
  });

  const field = (
    label: string,
    value: string,
    setValue: (v: string) => void,
    hint?: string,
    spread?: Record<string, unknown>,
  ) => (
    <label className="block text-sm">
      <span className="mb-1 block text-[var(--dim)]">
        {label}
        {hint ? <span className="text-xs"> — {hint}</span> : null}
      </span>
      <input
        {...spread}
        aria-label={`${label} for ${brief.name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
      />
    </label>
  );

  return (
    <form
      className="mt-4 space-y-3 border-t border-[var(--border)] pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!subject.trim()) {
          setFormError("Subject cannot be empty.");
          return;
        }
        setFormError("");
        save.mutate();
      }}
    >
      <p className="text-sm font-medium">
        New version of {brief.name} (current v{brief.version} stays untouched)
      </p>
      {field("Subject", subject, setSubject, undefined, FIELDS.createBriefVersion.subject)}
      {field("Style rules", styleRules, setStyleRules, undefined, FIELDS.createBriefVersion.styleRules)}
      {field("Required elements", required, setRequired, "comma-separated", FIELDS.createBriefVersion.required)}
      {field("Forbidden elements", forbidden, setForbidden, "comma-separated", FIELDS.createBriefVersion.forbidden)}
      {field("Palette", palette, setPalette, "#rrggbb colours, comma-separated", FIELDS.createBriefVersion.palette)}
      {field("Composition rule", composition, setComposition, undefined, FIELDS.createBriefVersion.composition)}
      <div className="grid grid-cols-2 gap-3">
        {field("Aspect ratio", aspectRatio, setAspectRatio, "e.g. 4:3", FIELDS.createBriefVersion.aspectRatio)}
        {field("Intended use", intendedUse, setIntendedUse, undefined, FIELDS.createBriefVersion.intendedUse)}
      </div>
      {field("Prompt template", promptTemplate, setPromptTemplate, undefined, FIELDS.createBriefVersion.promptTemplate)}
      {formError && (
        <p role="alert" className="text-sm text-[var(--bad)]">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)]"
      >
        Save as version {brief.version + 1}
      </button>
    </form>
  );
}
