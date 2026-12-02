import Link from "next/link";
import { CORRECTION_EMAIL, CORRECTION_FORM_URL, TWITTER_URL } from "@/lib/config";
import { getCities } from "@/lib/data";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

export const revalidate = false;

export const metadata = {
  title: "このサイトについて",
  description:
    "地方議員マップの運営者情報・データ出典・免責事項・訂正依頼窓口・中立性宣言。",
  alternates: { canonical: "/about" },
};

const h2: React.CSSProperties = { margin: "0 0 12px", fontSize: 18, fontWeight: 900, letterSpacing: "0.04em" };
const body: React.CSSProperties = { margin: "0 0 10px", fontSize: 14, fontWeight: 500, color: "#4a4437", lineHeight: 1.95 };
const small: React.CSSProperties = { margin: "6px 0 0", fontSize: 12.5, fontWeight: 500, color: "#8A7E68", lineHeight: 1.8 };
const linkStyle: React.CSSProperties = { color: "#2B5EA7", fontWeight: 700 };

export default async function AboutPage() {
  const cities = await getCities();

  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">方</span>
        <h1 className="sp-h1">このサイトについて</h1>
        <p className="sp-lead">
          地方議員マップの運営者情報・データ出典・免責事項・訂正依頼の窓口・中立性の考え方をまとめています。
          <br />
          <span style={{ fontSize: 13, color: "#8A7E68" }}>β版（2026年5月29日 公開）／最終更新: 2026年7月4日</span>
        </p>
      </section>

      <main className="sp-main">
        <section className="sp-card">
          <h2 style={h2}>地方議員マップとは</h2>
          <p style={body}>
            地方議員マップ（chihogiin.jp）は、政令指定都市の市議会議員を会派・選挙区・政党横断で
            一覧できる<strong>個人運営の非公式情報サイト</strong>です。
          </p>
          <p style={body}>
            対応している市（政令指定都市11市）：大阪市・名古屋市・横浜市・福岡市・札幌市の
            <strong>先行5市</strong>（経歴・委員会・公式SNS等まで整備済み）に加え、
            神戸市・川崎市・さいたま市・広島市・仙台市・<strong>京都市</strong>の<strong>基礎情報6市</strong>は、
            まず<strong>基礎情報（氏名・ふりがな・選挙区・所属会派）</strong>を公式名簿から掲載しています。
            順次、基礎情報6市の詳細整備と他の政令指定都市への拡張を進めます。
          </p>
          <p style={{ ...body, marginBottom: 0 }}>
            国会議員版は <a href="https://kokkaimap.jp" style={linkStyle}>kokkaimap.jp</a> で公開しています。
          </p>
        </section>

        <section className="sp-card" style={{ background: "#E3F0E8", borderColor: "#3E8E5C" }}>
          <h2 style={h2}>運営からのお願い</h2>
          <p style={body}>
            本サイトは<strong>個人運営のβ版</strong>です。サイトの安定運営と対応自治体の拡大には、サーバー費用・データ整備費用・法務確認費用などが継続的にかかります。
          </p>
          <p style={body}>
            現在は<strong>サイト応援金</strong>でご支援をお願いしていますが、将来的には<strong>クラウドファンディングなどの活用も視野に</strong>、長く運営を続けられる仕組みを考えています。
          </p>
          <p style={{ ...body, marginBottom: 0 }}>
            現状は政令指定都市11市（詳細整備の先行5市＋基礎情報の追加6市）ですが、随時更新・拡張していきます。至らない点も多々ありますが、温かい目で見守っていただけると嬉しいです。
          </p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>運営者情報</h2>
          <dl style={{ margin: 0 }}>
            {[
              ["運営", <>中島 真之助（個人）</>],
              ["連絡", <><a href="https://x.com/kokkai_map" style={linkStyle}>X: @kokkai_map</a>（DMで受け付けます）</>],
              ["運営方針", <>現時点では広告・スポンサーを掲載していません。今後、運営継続のためにクラウドファンディング等の市民支援を検討する場合があります。</>],
            ].map(([k, v], i) => (
              <div key={i as number} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 16px", padding: "12px 0", borderTop: i === 0 ? "none" : "1px solid #EFE3CB" }}>
                <dt style={{ fontWeight: 900, fontSize: 13.5, color: "#8A7E68", whiteSpace: "nowrap" }}>{k as string}</dt>
                <dd style={{ margin: 0, fontSize: 14, fontWeight: 500, color: "#4a4437", lineHeight: 1.8 }}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="sp-card">
          <h2 style={h2}>データ出典</h2>
          <p style={body}>
            掲載している議員データはすべて各市議会の公式ウェブサイトから取得しています。下記が一次情報源です。
          </p>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
            {cities.map((c) => (
              <li key={c.id} style={{ fontSize: 13.5, fontWeight: 500, color: "#4a4437" }}>
                <strong style={{ fontWeight: 900 }}>{c.name}</strong>：{" "}
                <a href={c.sources.byKaiha} style={linkStyle}>{c.councilName} 会派別名簿</a>
              </li>
            ))}
          </ul>
          <p style={small}>各議員ページにも個別の取得元URLと取得日を記載しています。</p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>データ精度の現状（β版）</h2>
          <p style={body}>
            公式名簿からの抽出時点で、一部のデータは暫定値を含みます。今後のアップデートで段階的に精度を上げていきます。
          </p>
          <p style={body}>
            <strong>以下の整備状況（名数）は先行5市（大阪・名古屋・横浜・福岡・札幌／計362名）についてのものです。</strong>
            2026年7月に追加した5市（神戸・川崎・さいたま・広島・仙台／計288名）は、現時点では
            <strong>基礎情報（氏名・ふりがな・選挙区・所属会派、当選回数は取得できた市のみ）</strong>を公式名簿から掲載しています。
            追加6市の経歴・委員会・公式SNS・本人発言などの詳細は今後順次整備します。合同・地域会派の所属政党は会派名からの暫定分類です。
          </p>
          <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6, fontSize: 13.5, fontWeight: 500, color: "#4a4437", lineHeight: 1.9 }}>
            <li><strong>基礎情報（氏名・選挙区・所属会派）</strong>：5市すべて公式名簿から完全取得済み（362名／362名）</li>
            <li><strong>経歴・役職</strong>：5市計 約189名分を整備済み（合計 333件のマイルストーン。議長・副議長・各党会派長・委員会委員長・副委員長を中心に、本人公式サイト・政党公式・議会公式からの一次情報をもとに記載、各項目に出典URLと確認日を付与）。残り 約 173名分は今後の更新で順次拡充。</li>
            <li><strong>一次情報出典リンク</strong>：約 148名分について、議会公式・政党公式・本人公式のURLを構造化リンク集として掲載。</li>
            <li><strong>現職議長・副議長</strong>：5市すべての現職議長・副議長を掲載済み（札幌：第37代議長 / 第43代副議長、大阪：杉村幸太郎議長・山田正和副議長、横浜：第56代議長 / 第61代副議長、名古屋・福岡含め、各市議会公式情報をもとに）。</li>
            <li><strong>常任委員会の委員長・副委員長</strong>：5市すべての常任委員会の委員長・副委員長 計約87名分を掲載済み（各市公式委員会別名簿および大阪市会公式 役員委員表PDFをもとに）。</li>
            <li><strong>公式SNS・本人サイト</strong>：5市計 約122名分について、本人公式X / Facebook / Instagram / 本人公式サイトのいずれかを掲載済み（reason 内の本人発信確認済みアカウントのみ）。残りは今後の更新で順次拡充。</li>
            <li><strong>政党所属（partyId）と合同会派の表示方針（全11市共通）</strong>：<strong>複数の政党が合流した合同会派</strong>（例：大阪「自由民主党・市民クラブ」、札幌「民主市民連合」、名古屋「名古屋民主市会議員団」、福岡「福岡市民クラブ」、横浜「日本維新の会・無所属の会」、川崎「みらい川崎市議会議員団」、さいたま「立憲・国民・無所属の会」、広島「自由民主党・市民クラブ」「市民連合・市民の声」、仙台「市民フォーラム仙台」「せんだい自民・参政の会」）に所属する議員は、特定の政党に無理に寄せず、政党表示を<strong>「合同会派」</strong>としています（会派の正式名称は各議員に表示します）。これは、合同会派には複数政党・無所属の議員が混在し、会派名だけでは各人の所属政党を断定できないためです。また、<strong>地域政党・ローカル会派</strong>（例：神戸「こうべ未来」「新しい自民党」、広島「ひろしま清風会」など）は<strong>「地域政党」</strong>として表示します。とくに神戸「新しい自民党」は、名称に「自民党」を含みますが<strong>自由民主党とは別の、神戸市の地域政治団体</strong>のため「地域政党」に分類しています。なお、京都市「維新・京都・国民市会議員団」については、<strong>京都市会の公式資料に各議員の所属政党が記載されていない</strong>ため、政党表示を<strong>「公式資料に記載なし」</strong>としています（会派の正式名称は各議員に表示します）。各議員の実際の所属政党は、本人発信情報等と照合でき次第、順次反映します。</li>
            <li><strong>ふりがな</strong>：公式名簿に振り仮名が掲載されていない議員（5市合計約20〜30名）については、一般的な読みを推定で表示しています。誤りがあればご指摘ください。</li>
            <li><strong>本人発言・議会質問の直接引用</strong>：352名分を掲載済み（2026年7月4日時点・全362名中）。残りの議員も各市議会会議録・本人公式SNS・本人公式blog・本人note等から段階的に整備します。各議員ページの「本人発言・議会質問」セクションに「会議録で本人発言を全件検索」リンクを常時表示しています。</li>
            <li><strong>議案への賛否記録</strong>：未整備。市議会公式の採決結果一覧から段階的に整備予定。</li>
            <li><strong>所属委員会</strong>：<strong>5市すべての362名全員について整備済み</strong>（札幌・名古屋・横浜・福岡は公式委員会別名簿、大阪は令和8年5月18日現在の役員委員表PDFをもとに）。</li>
            <li><strong>福岡市</strong>：公式名簿上の現職議員60名を掲載。議員定数62（欠員2の可能性）の差は次回追跡。</li>
          </ul>
          <p style={{ ...body, margin: "12px 0 0" }}>
            整備状況のリアルタイム数字（経歴・役職 整備済み議員数 等）は<Link href="/" style={linkStyle}>トップページ</Link>に掲載しています。本ページの数字は 2026-07-04 時点のものです。
          </p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>中立性宣言</h2>
          <p style={body}>
            本サイトは特定の政党・会派・議員・支援団体・宗教団体の影響を受けず、中立な立場で情報を整理しています。現在の運営資金は運営者個人が負担しています。
          </p>
          <p style={body}>
            現時点では広告・スポンサーを掲載していません。今後、運営継続のためにクラウドファンディング等の市民支援を検討する場合があります。その場合も、<strong>編集方針・掲載基準に影響を与える支援は受け付けません</strong>。特定の政党・会派・議員に有利または不利な扱いを依頼する条件付きの支援は、金額の多寡にかかわらずお断りします。
          </p>
          <p style={{ ...body, marginBottom: 0 }}>
            特定の議員を有利または不利に扱う意図はありません。すべての議員を機械的・公平に表示しています。
          </p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>免責事項</h2>
          <p style={body}>
            本サイトの情報は公式名簿をもとに作成していますが、最新の情報と一致しない場合があります（会派変更・離党・補欠選挙等は反映が遅れる可能性があります）。掲載情報に誤りがあった場合、本サイト運営者は<strong>その結果生じたいかなる損害についても責任を負いません</strong>。
          </p>
          <p style={{ ...body, marginBottom: 0 }}>
            投票・支持判断などの最終的な意思決定は、各市議会の公式情報や本人発信情報を直接ご確認のうえ行ってください。
          </p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>訂正・削除依頼</h2>
          <p style={body}>
            掲載情報の訂正・削除・追加のご依頼は、以下のいずれかからご連絡ください。可能な限り速やかに確認・対応します。
          </p>
          <ul style={{ margin: 0, padding: "14px 16px", listStyle: "none", display: "flex", flexDirection: "column", gap: 8, borderRadius: 14, background: "#FBF6EC", border: "2px solid #EFE3CB", fontSize: 13.5, fontWeight: 500, color: "#4a4437" }}>
            {CORRECTION_FORM_URL ? (
              <li><strong>訂正依頼フォーム:</strong> <a href={CORRECTION_FORM_URL} style={linkStyle}>{CORRECTION_FORM_URL}</a></li>
            ) : (
              <li><strong>訂正依頼フォーム:</strong> <span style={{ color: "#8A7E68" }}>（準備中）</span></li>
            )}
            <li><strong>メール:</strong> <a href={`mailto:${CORRECTION_EMAIL}?subject=${encodeURIComponent("【訂正依頼】地方議員マップ")}`} style={linkStyle}>{CORRECTION_EMAIL}</a></li>
            <li><strong>X DM:</strong> <a href={TWITTER_URL} style={linkStyle}>@kokkai_map</a></li>
          </ul>
          <p style={{ ...body, margin: "10px 0 0" }}>
            議員ご本人および関係者からのご連絡を優先的に対応します。一次情報源（公式ページのURL等）を併せてお送りいただけると確認がスムーズです。
          </p>
        </section>

        <section className="sp-card">
          <h2 style={h2}>プライバシー</h2>
          <p style={{ ...body, marginBottom: 0 }}>
            本サイトは閲覧者の個人情報を収集しません。サーバーホスティング（Vercel）が技術的に必要な範囲でアクセスログを保持しますが、運営者がそれを閲覧することはありません。Cookie や追跡タグは使用していません。
          </p>
        </section>

        <p className="sp-note">本サイトは個人が運営する非公式情報サイトです。</p>
      </main>
    </CrayonPage>
  );
}
