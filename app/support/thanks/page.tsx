import { stripe } from "@/lib/stripe";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "応援ありがとうございました",
  description: "地方議員マップへの応援、ありがとうございます。",
  robots: { index: false, follow: false },
};

export default async function ThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const sp = await searchParams;
  const sessionId = sp.session_id;

  let amount: number | null = null;
  let isPaid = false;
  let isTestMode = false;
  let donorName = "";

  if (sessionId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      isPaid = session.payment_status === "paid";
      isTestMode = session.livemode === false;
      amount = session.amount_total ?? null;
      donorName = (session.metadata?.donor_name as string) ?? "";
    } catch (e) {
      console.warn("[thanks] failed to retrieve session:", e);
    }
  }

  return (
    <CrayonPage color={COLORS.green} backHref="/" backLabel="← トップにもどる">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">♥</span>
        <h1 className="sp-h1">応援ありがとうございました</h1>
        <p className="sp-lead">
          {amount && isPaid && (
            <>
              <strong style={{ color: "#3E8E5C", fontSize: 22 }}>¥{amount.toLocaleString()}</strong> をご応援いただきました。
              <br />
            </>
          )}
          {donorName && (
            <>
              {donorName} さん、ありがとうございます。
              <br />
            </>
          )}
          いただいた応援金は、地方議員マップの運営費（サーバー・データ整備・法務確認等）に大切に使わせていただきます。
        </p>
      </section>

      <main className="sp-main">
        {isTestMode && (
          <section className="sp-card" style={{ background: "#FDF5E1", borderColor: "#E9D8AE", textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#8a6d2f", lineHeight: 1.8 }}>
              テストモードでの決済です。実際のカードへの請求は発生していません。
            </p>
          </section>
        )}

        <section className="sp-cta-band">
          <p className="sp-cta-lead">これからも地方議員マップをよろしくお願いします。</p>
          <div className="sp-cta-row">
            <a className="sp-cta sp-cta-primary" href="/">トップに戻る</a>
            <a className="sp-cta sp-cta-secondary" href="https://kokkaimap.jp" target="_blank" rel="noopener">国会議員マップ →</a>
          </div>
        </section>
      </main>
    </CrayonPage>
  );
}
