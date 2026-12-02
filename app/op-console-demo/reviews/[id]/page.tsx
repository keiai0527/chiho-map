import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getReviewById,
  getReviewAuditLogs,
  findQueueByReviewId,
  reviewCategory,
} from "@/lib/server-store";
import { describeFlag } from "@/lib/moderation";
import { forcePromotePendingReview } from "@/app/actions/moderate-review";
import { AIAssessment } from "@/components/AIAssessment";
import { ReviewDecisionPanel, UnpublishPanel } from "@/components/DecisionPanel";
import { buildMemberLabelMap, StatusBadge, Stars, fmtDate } from "../../ui";

export const dynamic = "force-dynamic";

const ACTION_LABEL: Record<string, string> = {
  "review-paid": "決済確認（自動）",
  "review-notified": "運営者へ初回通知（自動）",
  "review-reminder": "再通知（自動cron）",
  review_approved: "公開",
  review_rejected: "却下（非公開）",
  review_unpublished: "公開取り下げ（非公開）",
  review_force_promoted: "強制昇格（救出）",
};

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const review = await getReviewById(id);
  if (!review) notFound();

  const [logs, queue, labels] = await Promise.all([
    getReviewAuditLogs(id),
    findQueueByReviewId(id),
    buildMemberLabelMap([review]),
  ]);
  const cat = reviewCategory(review);
  const { name, party } = labels.get(review.memberId) ?? { name: review.memberId, party: "—" };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/op-console-demo/reviews?cat=${cat}`} className="text-xs text-muted-foreground hover:text-primary">
        ← 口コミ一覧へ戻る
      </Link>

      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-primary">{name}</span>
            <span className="text-xs text-muted-foreground">{party}</span>
            <Stars rating={review.rating} />
            <span className="rounded bg-muted px-2 py-0.5 text-xs">{review.caseType}</span>
          </div>
          <StatusBadge category={cat} />
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{review.content}</p>
      </div>

      {review.flags.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs">
          <p className="font-bold text-amber-900">自動検出フラグ</p>
          <ul className="mt-1 list-disc pl-5 text-amber-800">
            {review.flags.map((f, i) => (
              <li key={i}>{describeFlag(f)}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="mb-2 text-sm font-bold text-primary">AI判定</p>
        <AIAssessment reviewId={review.id} />
      </div>

      <div className="rounded-lg border-2 border-slate-300 bg-white p-4">
        <p className="mb-1 text-sm font-bold text-primary">この口コミを処理する</p>
        {cat === "review_pending" && (
          <ReviewDecisionPanel queueId={queue?.id ?? ""} reviewId={review.id} memberId={review.memberId} />
        )}
        {cat === "published" && <UnpublishPanel reviewId={review.id} memberId={review.memberId} />}
        {cat === "pending_payment" && (
          <form action={forcePromotePendingReview} className="flex flex-wrap items-center gap-2 pt-2">
            <input type="hidden" name="reviewId" value={review.id} />
            <input type="hidden" name="memberId" value={review.memberId} />
            <button type="submit" name="target" value="published" className="rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
              ✅ 即時公開
            </button>
            <button type="submit" name="target" value="under_review" className="rounded bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700">
              ⚠️ 要審査に移動
            </button>
          </form>
        )}
        {(cat === "unpublished" || cat === "deleted") && (
          <p className="text-sm text-muted-foreground">
            この口コミは{cat === "unpublished" ? "非公開" : "削除済み（却下）"}です。履歴は下の監査ログをご覧ください。
          </p>
        )}
      </div>

      <div className="rounded-lg border border-border bg-surface p-4 text-xs">
        <p className="mb-2 text-sm font-bold text-primary">技術情報</p>
        <dl className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          <Row k="review_id" v={review.id} />
          <Row k="member_id" v={review.memberId} />
          <Row k="IPハッシュ" v={review.ipHash} />
          <Row k="Stripe session" v={review.stripeSessionId ?? "—"} />
          <Row k="通知回数" v={String(review.notificationCount)} />
        </dl>
      </div>

      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="mb-3 text-sm font-bold text-primary">監査ログ（いつ・誰が・なぜ）</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
          <span>投稿: {fmtDate(review.createdAt)}</span>
          <span>決済確認: {fmtDate(review.paymentCompletedAt)}</span>
          <span>Webhook: {fmtDate(review.webhookProcessedAt)}</span>
          <span>最終通知: {fmtDate(review.lastNotifiedAt)}</span>
          <span>公開: {fmtDate(review.publishedAt)}</span>
          <span>非公開/削除: {fmtDate(review.removedAt)}</span>
        </div>
        <ol className="mt-4 space-y-2 border-l-2 border-border pl-4">
          {logs.length === 0 ? (
            <li className="text-xs text-muted-foreground">操作履歴はまだありません。</li>
          ) : (
            logs.map((l) => (
              <li key={l.id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-slate-400" />
                <p className="font-bold text-primary">
                  {ACTION_LABEL[l.actionType] ?? l.actionType}
                  <span className="ml-2 font-normal text-muted-foreground">{fmtDate(l.createdAt)}</span>
                </p>
                <p className="text-muted-foreground">
                  操作者: {l.operator}
                  {l.decisionReason && l.decisionReason !== "（理由なし）" && <> ／ 理由: {l.decisionReason}</>}
                </p>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-muted-foreground">{k}:</dt>
      <dd className="break-all font-mono text-[11px]">{v}</dd>
    </div>
  );
}
