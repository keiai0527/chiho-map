import { NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  getReviewsUnderReview,
  markReviewRenotified,
  claimInitialReviewNotification,
  releaseInitialReviewNotification,
  addLog,
} from "@/lib/server-store";
import { sendReviewMail } from "@/lib/review-notify";

// 地方議員マップ：審査待ち口コミの自動再通知cron（国会版と同設計）。
//   未通知→救済 / 24h以上→再通知 / 72h以上→【要対応】。last_notified_atで24hに1回に制限。
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RENOTIFY_THROTTLE_HOURS = 24;
const URGENT_HOURS = 72;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const now = Date.now();
  const underReview = await getReviewsUnderReview();
  const result = { checked: underReview.length, notified: 0, skipped: 0, failed: 0,
    details: [] as Array<{ id: string; variant: string; waitingHours: number }> };

  for (const review of underReview) {
    const ageHours = (now - new Date(review.createdAt).getTime()) / 36e5;
    const lastMs = review.lastNotifiedAt ? new Date(review.lastNotifiedAt).getTime() : null;
    const hoursSinceNotified = lastMs == null ? Infinity : (now - lastMs) / 36e5;
    if (hoursSinceNotified < RENOTIFY_THROTTLE_HOURS) { result.skipped++; continue; }

    const neverNotified = review.notificationCount === 0;
    const variant: "rescue" | "reminder" | "urgent" = neverNotified
      ? "rescue"
      : ageHours >= URGENT_HOURS ? "urgent" : "reminder";

    if (neverNotified) {
      const claimed = await claimInitialReviewNotification(review.id);
      if (!claimed) { result.skipped++; continue; }
      try {
        await sendReviewMail(review, { variant, waitingHours: ageHours });
      } catch (e) {
        console.error("[cron review-reminders] rescue send failed:", review.id, e);
        await releaseInitialReviewNotification(review.id).catch(() => {});
        result.failed++; continue;
      }
    } else {
      try {
        await sendReviewMail(review, { variant, waitingHours: ageHours });
        await markReviewRenotified(review.id);
      } catch (e) {
        console.error("[cron review-reminders] renotify send failed:", review.id, e);
        result.failed++; continue;
      }
    }

    await addLog({
      id: `log-${crypto.randomUUID()}`,
      actionType: "review-reminder",
      decisionReason: `cron ${variant} (waiting ${Math.floor(ageHours)}h, prev count ${review.notificationCount})`,
      operator: "system:cron",
      relatedReviewId: review.id,
      snapshot: { variant, ageHours: Math.floor(ageHours) },
    });
    result.notified++;
    result.details.push({ id: review.id, variant, waitingHours: Math.floor(ageHours) });
  }
  return NextResponse.json({ ok: true, ...result });
}
