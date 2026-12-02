import Link from "next/link";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

export const metadata = {
  title: "プライバシーポリシー | 地方議員マップ",
};

// ページキャッシュ固定（次回デプロイまで）
export const revalidate = false;

const secH2: React.CSSProperties = { margin: 0, paddingLeft: 12, borderLeft: "4px solid #3E8E5C", fontSize: 18, fontWeight: 900, color: "#3A342B" };
const pvStyle = `
.pv-body{font-size:14px; font-weight:500; color:#4a4437; line-height:1.95;}
.pv-body p{margin:0 0 10px;}
.pv-body p:last-child{margin-bottom:0;}
.pv-body ul{margin:0; padding-left:20px; list-style:disc; display:flex; flex-direction:column; gap:6px;}
.pv-body a{color:#2B5EA7; font-weight:700; text-decoration:underline;}
.pv-body .pv-muted{font-size:12.5px; color:#8A7E68;}
`;

export default function PrivacyPage() {
  const basicItems = [
    {
      label: "収集する情報",
      value:
        "投稿内容、IPアドレスをハッシュ化した情報（当サイトのアプリケーション上ではハッシュ化して保存し、生のIPアドレスはDB・管理画面に保存していません。原則として当該ハッシュ情報のみで個人を直接特定することはできませんが、他の情報と組み合わさることで個人関連情報・個人情報に近く扱われる可能性があります）、ブラウザ情報、Stripe 決済時の決済情報（カード番号は当サイトに保管されません）、訂正依頼・削除依頼フォームでご提供いただいた連絡先情報",
    },
    {
      label: "利用目的",
      value:
        "サービス運営、不正利用・スパム投稿の防止、法令に基づく開示請求への対応、訂正依頼・削除依頼への対応、サイト改善のための統計分析",
    },
    {
      label: "保存期間",
      value:
        "IPハッシュは6ヶ月間、投稿内容は削除依頼または運営判断により削除されるまで、決済関連情報は会計法令に従い保管、訂正・削除依頼の連絡先は対応完了後合理的な期間内に削除",
    },
    {
      label: "第三者提供",
      value:
        "原則として行いません。ただし、裁判所その他の権限ある機関からの法令に基づく正当な開示請求があった場合に限り、必要な範囲で開示します",
    },
    {
      label: "個人情報の管理責任者",
      value:
        "本サイトの運営責任者（詳細は特定商取引法に基づく表記をご参照ください）",
    },
    {
      label: "お問い合わせ",
      value: "info@kokkaimap.jp",
    },
  ];

  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">私</span>
        <h1 className="sp-h1">プライバシーポリシー</h1>
        <p className="sp-lead">
          本サイト「地方議員マップ」における個人情報の取扱いについて、以下のとおり定めます。
        </p>
      </section>

      <main className="sp-main">
        <style dangerouslySetInnerHTML={{ __html: pvStyle }} />

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>基本事項</h2>
          <dl className="sp-card pv-body" style={{ margin: 0 }}>
            {basicItems.map((i, idx) => (
              <div key={i.label} style={{ padding: "12px 0", borderTop: idx === 0 ? "none" : "1px solid #EFE3CB" }}>
                <dt style={{ fontWeight: 900, color: "#3A342B" }}>{i.label}</dt>
                <dd style={{ margin: "4px 0 0", lineHeight: 1.9 }}>{i.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>発信者情報開示請求への対応方針</h2>
          <div className="sp-card pv-body">
            <p>
              本サイトは、
              <strong>情報流通プラットフォーム対処法（旧プロバイダ責任制限法）</strong>
              に基づく発信者情報開示請求に対し、以下の方針で対応します。
            </p>
            <ul>
              <li>裁判所からの正当な発信者情報開示命令には、運営者の判断により遅滞なく適切な範囲で開示します。</li>
              <li>法令上の要件を満たした任意開示請求（権利侵害が明白な場合等）については、必要に応じて投稿者へ意見照会を行ったうえで、運営者の判断により対応します。</li>
              <li>開示の対象となる情報は、投稿日時、IPアドレスのハッシュ値、決済記録（Stripe 決済時に当サイトに保存される範囲）等です。</li>
              <li>請求は <strong>info@kokkaimap.jp</strong>{" "}宛にお寄せください。請求の受付・回答には個人運営の都合上、相応のお時間をいただく場合があります。</li>
            </ul>
            <p className="pv-muted" style={{ marginTop: 10 }}>
              ※ 投稿者の身元を運営者が完全に把握しているわけではありません。Stripe 経由の決済情報を含めても個人特定には別途の手続が必要となる場合があります。
            </p>
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>Cookie・アクセス解析</h2>
          <div className="sp-card pv-body">
            <p>
              本サイトは、現時点で Cookie や追跡タグ（アクセス解析タグ等）を使用していません。閲覧者を識別・追跡するための Cookie は設定していません。
            </p>
            <p>
              サーバーホスティング（Vercel）が、サービス提供上で技術的に必要な範囲でアクセスログを保持する場合がありますが、運営者がこれを個人の識別・追跡の目的で利用することはありません。
            </p>
            <p>
              将来、サイト改善のためにアクセス解析等を導入する場合は、本ポリシーを事前に改訂し、収集する情報の範囲を明示します。
            </p>
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>外部送信される情報について</h2>
          <div className="sp-card pv-body">
            <p>
              本サイトでは、決済処理のため、Stripe Inc.（アメリカ合衆国）に決済情報を送信します。送信される情報はカード認証に必要な範囲に限られ、当サイトはカード番号を保持しません。
            </p>
            <p>
              また、訂正依頼・削除依頼の運営者通知メール送信のため、Resend Inc.（アメリカ合衆国）に運営者メールアドレスおよび依頼内容の写しを送信します。
            </p>
            <p>
              投稿コンテンツや個人情報を AI 等の外部サービスに送信して解析・要約することは現時点ではありません。将来的に AI 要約を導入する場合は、本ポリシーを改訂し、対象範囲を明示します。
            </p>
            <p className="pv-muted" style={{ paddingTop: 10, marginTop: 6, borderTop: "1px solid #EFE3CB" }}>
              <strong>※ ホスティング・外部サービスのアクセスログについて</strong>
              ：当サイトのアプリケーション上では、IPアドレスをハッシュ化して保存します。
              ただし、利用するホスティング（Vercel）、データベース（Neon）、決済（Stripe）、メール配信（Resend）等の外部サービスにおいて、
              サービス提供のために接続情報（生のIPアドレス、リクエストヘッダ等）が一定期間ログとして保存される場合があります。
              これらのログは当サイト運営者が直接管理するものではなく、各サービス事業者のプライバシーポリシーに従って取り扱われます。
            </p>
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>開示・訂正・削除・利用停止の請求</h2>
          <div className="sp-card pv-body">
            <p>
              ご自身の投稿・問い合わせに関する情報の開示・訂正・削除・利用停止のご請求は、本人確認のうえ対応いたします。
              <strong>info@kokkaimap.jp</strong> までメールでご連絡いただくか、
              <Link href="/takedown">削除依頼フォーム</Link>
              ／
              <Link href="/correction">訂正依頼フォーム</Link>
              をご利用ください。個人運営の都合上、回答にはお時間をいただく場合があります。
            </p>
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>未成年者からの個人情報取得について</h2>
          <div className="sp-card pv-body">
            <p>
              本サイトは、原則として<strong>18歳以上の方</strong>のご利用を想定しています。18歳未満の方が口コミ投稿（有料）または応援金決済をご利用になる場合は、
              <strong>事前に保護者（親権者）の同意を得てください</strong>。同意なくご利用された場合、当該投稿・決済について、保護者からのお申し出により取り消し・無効化のうえ、可能な範囲で返金等の対応を行います。
            </p>
            <p>
              運営者は、利用者から年齢を自動取得・自動判定する仕組みを持たないため、年齢確認は利用者および保護者の自己申告・自己責任に依拠します。
            </p>
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={secH2}>セキュリティ管理措置</h2>
          <div className="sp-card pv-body">
            <p>
              本サイトは、HTTPS による通信暗号化、サーバー側でのアクセス制御、決済情報の外部代行委託（Stripe）、IPアドレスのハッシュ化保存、管理画面の認証保護等により、収集した情報の漏えい・改ざん・不正アクセスの防止に努めています。
            </p>
          </div>
        </section>

        <section className="sp-related" style={{ padding: 0 }}>
          <h2 className="sp-rel-h">関連ページ</h2>
          <div className="sp-rels">
            <Link className="sp-rel" href="/terms">利用規約</Link>
            <Link className="sp-rel" href="/guidelines">投稿ガイドライン</Link>
            <Link className="sp-rel" href="/takedown">削除依頼フォーム</Link>
            <Link className="sp-rel" href="/tokushoho">特定商取引法に基づく表記</Link>
          </div>
        </section>

        <p className="sp-note">
          本ポリシーは個人情報の保護に関する法律（個人情報保護法）に準拠して策定しています。必要に応じて改訂されます。最終改訂日：2026-05-31
        </p>
      </main>
    </CrayonPage>
  );
}
