import Link from "next/link";
import {
  getReviewCategoryCounts,
  getReviewSystemHealth,
  getStats,
  type ReviewCategory,
} from "@/lib/server-store";

export const dynamic = "force-dynamic";

const CARDS: { cat: ReviewCategory; label: string; cls: string; num: string }[] = [
  { cat: "review_pending", label: "審査待ち", cls: "border-rose-300 bg-rose-50", num: "text-rose-700" },
  { cat: "published", label: "公開中", cls: "border-emerald-300 bg-emerald-50", num: "text-emerald-700" },
  { cat: "unpublished", label: "非公開", cls: "border-slate-300 bg-slate-100", num: "text-slate-700" },
  { cat: "deleted", label: "削除済み", cls: "border-neutral-400 bg-neutral-100", num: "text-neutral-800" },
];

export default async function DashboardPage() {
  const [counts, health, stats] = await Promise.all([
    getReviewCategoryCounts(),
    getReviewSystemHealth(),
    getStats(),
  ]);
  const openTakedowns =
    stats.takedownsByStatus.received +
    stats.takedownsByStatus.under_review +
    stats.takedownsByStatus.consultation_started;
  const healthBad =
    health.neverNotified > 0 || health.stale72h > 0 || health.pendingPayment > 0;

  return (
    <div className="space-y-6">
      <Link
        href="/op-console-demo/health"
        className={`flex items-center justify-between gap-3 rounded-lg border-2 px-5 py-3 ${
          healthBad ? "border-rose-400 bg-rose-50 hover:bg-rose-100" : "border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
        }`}
      >
        <span className="flex items-center gap-2 text-sm font-bold">
          <span className={`text-lg ${healthBad ? "text-rose-600" : "text-emerald-600"}`}>{healthBad ? "⚠️" : "✅"}</span>
          <span className={healthBad ? "text-rose-900" : "text-emerald-900"}>
            {healthBad ? "口コミシステムに要確認の項目があります" : "口コミシステム正常"}
          </span>
        </span>
        <span className="text-xs text-muted-foreground">システム診断を見る →</span>
      </Link>

      <section>
        <h2 className="mb-3 text-base font-bold text-primary">口コミの状況</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {CARDS.map((c) => (
            <Link
              key={c.cat}
              href={`/op-console-demo/reviews?cat=${c.cat}`}
              className={`rounded-lg border-2 p-4 transition hover:shadow-sm ${c.cls}`}
            >
              <p className="text-xs font-medium text-slate-600">{c.label}</p>
              <p className={`mt-1 text-3xl font-bold tabular-nums ${c.num}`}>{counts[c.cat]}</p>
              <p className="mt-1 text-[11px] text-slate-500">件 →</p>
            </Link>
          ))}
        </div>
      </section>

      {counts.pending_payment > 0 && (
        <Link
          href="/op-console-demo/reviews?cat=pending_payment"
          className="flex items-center gap-3 rounded-lg border border-rose-400 bg-rose-50 px-5 py-3 text-sm hover:bg-rose-100"
        >
          <span className="font-bold text-rose-900">🚨 決済済み・状態未昇格の疑い {counts.pending_payment} 件</span>
          <span className="text-xs text-rose-700">（未払いの離脱も含む。クリックで確認・強制公開できます）</span>
        </Link>
      )}

      <section>
        <h2 className="mb-3 text-base font-bold text-primary">運営メモ</h2>
        <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <Mini label="今月の新規投稿" value={stats.last30Days.newReviews} />
          <Mini label="削除依頼（受付中）" value={openTakedowns} href="/op-console-demo/takedowns" alert={openTakedowns > 0} />
          <Mini label="平均TAT（時間）" value={stats.avgTurnaroundHours} />
          <Mini label="24h以上 未審査" value={health.stale24h} href="/op-console-demo/reviews?cat=review_pending" alert={health.stale24h > 0} />
        </div>
      </section>
    </div>
  );
}

function Mini({ label, value, href, alert }: { label: string; value: number | string; href?: string; alert?: boolean }) {
  const inner = (
    <div className={`rounded border p-3 ${alert ? "border-rose-300 bg-rose-50" : "border-border bg-surface"}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold ${alert ? "text-rose-700" : "text-primary"}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
