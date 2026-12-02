import "server-only";
import { sendOperatorMail } from "@/lib/mailer";
import { getMemberById } from "@/lib/data";
import type { StoredReview } from "@/lib/server-store";

// 地方議員マップの口コミ審査 運営者通知メールを1か所で組み立てる（国会版と同設計）。
// Webhook（初回）と cron（再通知）の両方がここを使い、文面のズレを防ぐ。
const SITE = "https://chihogiin.jp";

async function memberLabel(memberId: string): Promise<string> {
  try {
    const m = await getMemberById(memberId);
    return m?.name ? `${m.name}（${memberId}）` : memberId;
  } catch {
    return memberId;
  }
}

export type ReviewNotifyVariant = "new" | "rescue" | "reminder" | "urgent";

export async function sendReviewMail(
  review: StoredReview,
  opts: {
    livemode?: boolean | null;
    variant: ReviewNotifyVariant;
    waitingHours?: number;
  },
) {
  const name = await memberLabel(review.memberId);
  const consoleUrl = `${SITE}/op-console-demo/reviews`;
  const excerpt =
    review.content.length > 200 ? review.content.slice(0, 200) + "…" : review.content;
  const modeLabel =
    opts.livemode === false ? "テスト" : opts.livemode ? "本番" : "不明";
  const waiting =
    opts.waitingHours != null
      ? opts.waitingHours >= 48
        ? `約${Math.floor(opts.waitingHours / 24)}日`
        : `約${Math.floor(opts.waitingHours)}時間`
      : "";

  let subject: string;
  let lead: string;
  switch (opts.variant) {
    case "new":
      subject = `【地方議員マップ】⚠️ 要審査の口コミ投稿（${review.id}）`;
      lead = "口コミ審査キューに新しい投稿が入りました。72時間以内のご対応をお願いします。";
      break;
    case "rescue":
      subject = `【地方議員マップ】⚠️ 未通知の審査待ち口コミ（${review.id}）`;
      lead = `通知が送られていなかった審査待ちの口コミがあります（${waiting}経過）。ご確認ください。`;
      break;
    case "reminder":
      subject = `【地方議員マップ】⏰ 審査待ちの口コミがあります（${review.id}）`;
      lead = `${waiting}以上 審査待ちのままの口コミがあります。ご対応をお願いします。`;
      break;
    case "urgent":
      subject = `【地方議員マップ】【要対応】審査待ちの口コミが放置されています（${review.id}）`;
      lead = `${waiting}以上 審査されていない口コミがあります。早急なご対応をお願いします。`;
      break;
  }

  const lines: (string | null)[] = [
    lead,
    "",
    `議員: ${name}`,
    `議員ID: ${review.memberId}`,
    `評価: ${review.rating}★`,
    `分類: ${review.caseType}`,
    `投稿ID: ${review.id}`,
    review.flags.length ? `自動検出フラグ: ${review.flags.join(", ")}` : null,
    opts.waitingHours != null ? `審査待ち経過: ${waiting}` : null,
    review.notificationCount > 0 ? `これまでの通知回数: ${review.notificationCount}回` : null,
    `モード: ${modeLabel}`,
    "",
    "本文:",
    excerpt,
    "",
    "管理画面（審査キュー）:",
    consoleUrl,
  ];

  return sendOperatorMail({ subject, text: lines.filter((l) => l !== null).join("\n") });
}
