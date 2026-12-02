import Link from "next/link";
import crypto from "node:crypto";
import { stripe } from "@/lib/stripe";
import {
  findReviewByStripeSession,
  promoteReviewAfterPayment,
  addToQueue,
  recordReviewPaymentProcessed,
  claimInitialReviewNotification,
  releaseInitialReviewNotification,
} from "@/lib/server-store";
import { sendReviewMail } from "@/lib/review-notify";
import { CrayonPage } from "@/app/preview/machi-home/crayon";
import { COLORS } from "@/app/preview/machi-home/machi-data";

export const dynamic = "force-dynamic";

/**
 * Stripe Checkout からのリダイレクト先。
 * session_id を Stripe で検証 → 支払い完了なら DB の pending レコードを公開状態へ昇格。
 */
export default async function ReviewSentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { id: memberId } = await params;
  const sp = await searchParams;
  const sessionId = sp.session_id;

  if (!sessionId) {
    return ErrorView({
      memberId,
      title: "投稿状態を取得できませんでした",
      message: "決済セッションの情報がありません。",
    });
  }

  let isPaid = false;
  let isTestMode = false;
  let errorMsg: string | null = null;

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    isPaid = session.payment_status === "paid";
    isTestMode = session.livemode === false;
  } catch (e) {
    errorMsg = e instanceof Error ? e.message : "決済情報の取得に失敗しました";
  }

  if (errorMsg) {
    return ErrorView({
      memberId,
      title: "決済確認エラー",
      message: errorMsg,
      tone: "rose",
    });
  }

  if (!isPaid) {
    return ErrorView({
      memberId,
      title: "決済が完了していません",
      message: "支払いが完了していないため、投稿は受け付けられませんでした。",
    });
  }

  const review = await findReviewByStripeSession(sessionId);
  if (!review) {
    return ErrorView({
      memberId,
      title: "投稿データが見つかりません",
      message:
        "決済は完了していますが、投稿データを見つけられませんでした。お問い合わせ窓口までご連絡ください。",
      tone: "amber",
    });
  }

  // 監査用タイムスタンプを記録（冪等）。
  await recordReviewPaymentProcessed(review.id);

  let isQueued = review.status === "under_review";
  if (review.status === "pending_payment") {
    // β版の方針: 機微キーワードの有無にかかわらず全件を運営者事前審査キューへ。
    isQueued = true;
    await promoteReviewAfterPayment(review.id, "under_review");
    await addToQueue({
      id: `q-${crypto.randomUUID()}`,
      reviewId: review.id,
      memberId: review.memberId,
      content: review.content,
      rating: review.rating,
      caseType: review.caseType,
      autoFlags: review.flags || [],
    });
  }

  // 運営者への初回通知（webhook と競合しても claim を取れた側だけが送る＝二重送信なし）。
  const finalStatus =
    review.status === "pending_payment" ? "under_review" : review.status;
  if (finalStatus === "under_review" || finalStatus === "published") {
    const claimed = await claimInitialReviewNotification(review.id);
    if (claimed) {
      try {
        await sendReviewMail(
          { ...review, status: finalStatus },
          { livemode: !isTestMode, variant: "new" },
        );
      } catch (e) {
        console.error("[review-sent] operator mail send failed:", e);
        await releaseInitialReviewNotification(review.id).catch(() => {});
      }
    }
  }

  return (
    <CrayonPage color={COLORS.green} backHref={`/giin/${memberId}`} backLabel="← 議員ページに戻る">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true" style={{ background: isQueued ? "#d9a441" : "#3E8E5C" }}>✓</span>
        <h1 className="sp-h1">投稿を受け付けました（事前審査中）</h1>
        <p className="sp-lead">
          β版の方針により、投稿は原則として全件、運営者による確認後に公開します。確認には最大72時間程度かかる場合があります。
          ご投稿ありがとうございました。
        </p>
      </section>

      <main className="sp-main">
        {isTestMode && (
          <div style={{ maxWidth: 420, margin: "0 auto", borderRadius: 14, padding: "12px 16px", background: "#FDF5E1", border: "2px solid #E9D8AE", textAlign: "center", fontSize: 13, fontWeight: 700, color: "#8a6d2f", lineHeight: 1.8 }}>
            テストモードでの決済です。実際のカードへの請求は発生していません。
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <Link className="sp-cta sp-cta-primary" href={`/giin/${memberId}`}>議員ページに戻る</Link>
          <Link className="sp-cta sp-cta-secondary" href="/">トップへ</Link>
        </div>

        <div style={{ maxWidth: 460, margin: "0 auto", width: "100%", borderRadius: 22, padding: 24, textAlign: "left", background: "#FBEDE9", border: "2px solid #E7C4BC", display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#9a4436" }}>サイトを応援してくれませんか？</p>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 500, color: "#7d4034", lineHeight: 1.85 }}>
            このサイトは個人で1人で運営しています。サーバー費用などをまかなうため、
            無理のない範囲でご応援いただけると、運営を続けられます。
          </p>
          <Link
            href="/support"
            style={{ display: "inline-flex", alignSelf: "flex-start", alignItems: "center", minHeight: 44, padding: "8px 20px", borderRadius: 999, background: "#c0392b", color: "#FFFDF7", fontSize: 14, fontWeight: 900, border: "2px solid #3A342B" }}
          >
            ♥ 応援ページへ
          </Link>
        </div>
      </main>
    </CrayonPage>
  );
}

function ErrorView({
  memberId,
  title,
  message,
  tone = "muted",
}: {
  memberId: string;
  title: string;
  message: string;
  tone?: "muted" | "rose" | "amber";
}) {
  const toneStyle: React.CSSProperties =
    tone === "rose"
      ? { color: "#9a4436", background: "#FBEDE9", border: "2px solid #E7C4BC", borderRadius: 14, padding: "12px 16px" }
      : tone === "amber"
        ? { color: "#8a6d2f", background: "#FDF5E1", border: "2px solid #E9D8AE", borderRadius: 14, padding: "12px 16px" }
        : { color: "#6B6050" };

  return (
    <CrayonPage color={COLORS.green} backHref={`/giin/${memberId}`} backLabel="← 議員ページに戻る">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true" style={{ background: tone === "rose" ? "#c0392b" : "#3E8E5C" }}>!</span>
        <h1 className="sp-h1">{title}</h1>
      </section>

      <main className="sp-main">
        <p style={{ maxWidth: 520, margin: "0 auto", textAlign: "center", fontSize: 14, fontWeight: 500, lineHeight: 1.9, ...toneStyle }}>
          {message}
        </p>
        <div style={{ textAlign: "center" }}>
          <Link className="sp-cta sp-cta-primary" href={`/giin/${memberId}`}>議員ページに戻る</Link>
        </div>
      </main>
    </CrayonPage>
  );
}
