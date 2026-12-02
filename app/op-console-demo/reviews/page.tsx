import Link from "next/link";
import {
  getAllReviews,
  reviewCategory,
  REVIEW_CATEGORY_META,
  type StoredReview,
  type ReviewCategory,
} from "@/lib/server-store";
import { buildMemberLabelMap, StatusBadge, Stars, fmtDate } from "../ui";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER: ReviewCategory[] = [
  "review_pending",
  "published",
  "unpublished",
  "deleted",
  "pending_payment",
];

type Search = {
  cat?: string;
  party?: string;
  rating?: string;
  q?: string;
  from?: string;
  to?: string;
};

export default async function ReviewsListPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const cat = (CATEGORY_ORDER.includes(sp.cat as ReviewCategory)
    ? sp.cat
    : "review_pending") as ReviewCategory;

  const all = await getAllReviews();
  const labels = await buildMemberLabelMap(all);

  const counts = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<ReviewCategory, number>;
  for (const r of all) counts[reviewCategory(r)]++;

  const partyFilter = sp.party?.trim() || "";
  const ratingFilter = sp.rating ? Number(sp.rating) : 0;
  const q = sp.q?.trim() || "";
  const fromTs = sp.from ? new Date(sp.from).getTime() : null;
  const toTs = sp.to ? new Date(sp.to + "T23:59:59").getTime() : null;

  let rows = all
    .map((r) => ({ r, label: labels.get(r.memberId) ?? { name: r.memberId, party: "—" } }))
    .filter(({ r }) => reviewCategory(r) === cat);

  const partyOptions = Array.from(new Set(rows.map(({ label }) => label.party))).sort();

  if (partyFilter) rows = rows.filter(({ label }) => label.party === partyFilter);
  if (ratingFilter) rows = rows.filter(({ r }) => r.rating === ratingFilter);
  if (q) {
    const qq = q.toLowerCase();
    rows = rows.filter(
      ({ r, label }) =>
        r.content.toLowerCase().includes(qq) ||
        label.name.toLowerCase().includes(qq) ||
        r.id.toLowerCase().includes(qq),
    );
  }
  if (fromTs) rows = rows.filter(({ r }) => new Date(r.createdAt).getTime() >= fromTs);
  if (toTs) rows = rows.filter(({ r }) => new Date(r.createdAt).getTime() <= toTs);

  rows.sort((a, b) => new Date(b.r.createdAt).getTime() - new Date(a.r.createdAt).getTime());

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-primary">口コミ管理</h1>
        <span className="text-xs text-muted-foreground">全 {all.length} 件</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_ORDER.map((c) => {
          const meta = REVIEW_CATEGORY_META[c];
          const active = c === cat;
          return (
            <Link
              key={c}
              href={`/op-console-demo/reviews?cat=${c}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                active ? "border-slate-900 bg-slate-900 text-white" : "border-border bg-surface text-slate-600 hover:bg-muted"
              }`}
            >
              {meta.label}
              <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20" : "bg-muted"}`}>
                {counts[c]}
              </span>
            </Link>
          );
        })}
      </div>

      <form method="get" className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface p-3 text-xs">
        <input type="hidden" name="cat" value={cat} />
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">キーワード</span>
          <input name="q" defaultValue={q} placeholder="本文・議員名・ID" className="w-44 rounded border border-border px-2 py-1" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">政党/市</span>
          <select name="party" defaultValue={partyFilter} className="rounded border border-border px-2 py-1">
            <option value="">すべて</option>
            {partyOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">評価</span>
          <select name="rating" defaultValue={ratingFilter || ""} className="rounded border border-border px-2 py-1">
            <option value="">すべて</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{"★".repeat(n)}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">投稿日 から</span>
          <input type="date" name="from" defaultValue={sp.from ?? ""} className="rounded border border-border px-2 py-1" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">まで</span>
          <input type="date" name="to" defaultValue={sp.to ?? ""} className="rounded border border-border px-2 py-1" />
        </label>
        <button type="submit" className="rounded bg-slate-900 px-3 py-1.5 font-bold text-white">絞り込む</button>
        <Link href={`/op-console-demo/reviews?cat=${cat}`} className="px-2 py-1.5 text-muted-foreground hover:text-primary">クリア</Link>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          該当する口コミはありません。
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <Th>投稿日</Th>
                <Th>議員</Th>
                <Th>政党/市</Th>
                <Th>評価</Th>
                <Th>ステータス</Th>
                <Th>自動検出</Th>
                <Th>本文（先頭）</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, label }) => (
                <ReviewRow key={r.id} r={r} name={label.name} party={label.party} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-3 py-2 font-medium">{children}</th>;
}

function ReviewRow({ r, name, party }: { r: StoredReview; name: string; party: string }) {
  return (
    <tr className="border-t border-border hover:bg-muted/30">
      <td className="px-3 py-2 align-top">
        <Link href={`/op-console-demo/reviews/${r.id}`} className="block whitespace-nowrap text-xs text-muted-foreground">
          {fmtDate(r.createdAt)}
        </Link>
      </td>
      <td className="px-3 py-2 align-top">
        <Link href={`/op-console-demo/reviews/${r.id}`} className="block font-bold text-primary hover:underline">{name}</Link>
      </td>
      <td className="px-3 py-2 align-top text-xs text-muted-foreground">{party}</td>
      <td className="px-3 py-2 align-top"><Stars rating={r.rating} /></td>
      <td className="px-3 py-2 align-top"><StatusBadge category={reviewCategory(r)} /></td>
      <td className="px-3 py-2 align-top text-xs">
        {r.flags.length > 0 ? (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">⚠️ {r.flags.length}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-3 py-2 align-top">
        <Link href={`/op-console-demo/reviews/${r.id}`} className="block max-w-[260px] truncate text-xs text-slate-600">
          {r.content.replace(/\s+/g, " ").slice(0, 60)}
        </Link>
      </td>
    </tr>
  );
}
