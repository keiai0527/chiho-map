"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";

function ReceivedInner() {
  const sp = useSearchParams();
  const n = sp.get("n");
  return (
    <CrayonPage color={COLORS.green} backHref="/" backLabel="← トップにもどる">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">✓</span>
        <h1 className="sp-h1">削除依頼を受け付けました</h1>
        <p className="sp-lead">
          受付番号は{" "}
          <span style={{ fontFamily: "ui-monospace, monospace", fontWeight: 900, color: "#3E8E5C" }}>#{n}</span> です。
          本サイトの投稿ガイドラインに照らして判断の上、結果を通知します。
        </p>
      </section>

      <main className="sp-main">
        <div style={{ borderRadius: 16, padding: "16px 18px", background: "#FDF5E1", border: "2px solid #E9D8AE", textAlign: "left" }}>
          <p style={{ margin: "0 0 6px", fontWeight: 900, color: "#8a6d2f" }}>返信までの目安</p>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            本サイトは個人で1人で運営しております。原則として5営業日以内のご返信を心がけておりますが、業務状況により<strong>1〜2週間お時間をいただく場合がございます</strong>。あらかじめご了承ください。
          </p>
          <p style={{ margin: "6px 0 0", fontSize: 13, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            判断にあたり、必要に応じて投稿者への意見照会を行うことがあります（情報流通プラットフォーム対処法（旧プロバイダ責任制限法）の趣旨に基づく手続き）。
          </p>
        </div>

        <div style={{ textAlign: "center" }}>
          <Link className="sp-cta sp-cta-primary" href="/">トップへ戻る</Link>
        </div>
      </main>
    </CrayonPage>
  );
}

export default function TakedownReceivedPage() {
  return (
    <Suspense>
      <ReceivedInner />
    </Suspense>
  );
}
