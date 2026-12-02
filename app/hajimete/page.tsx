import Link from "next/link";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

export const revalidate = false;

export const metadata = {
  title: "はじめての地方議会",
  description:
    "市議会議員ってなにをする人？ 市長との違い、政党と会派の違い、委員会、議会質問、陳情・請願までを、政治がはじめての人向けにやさしく解説します。",
  alternates: { canonical: "/hajimete" },
};

const LIFE_ITEMS = [
  "保育園", "学校・給食", "ゴミ収集", "道路・公園",
  "介護・福祉", "防災", "市営住宅", "上下水道", "地域の交通",
];

const BLOCKS: { n: string; title: string; body: React.ReactNode }[] = [
  {
    n: "1", title: "市議会議員ってなにをする人？",
    body: (
      <>市議会議員は、その市に住む人たちの代わりに、<strong>市のお金の使い道（予算）</strong>や
      <strong>市のルール（条例）</strong>を話し合って決める人です。選挙で選ばれ、ふだんは市役所の仕事をチェックしたり、
      住民の困りごとを議会で取り上げたりしています。</>
    ),
  },
  {
    n: "2", title: "市長と市議会は、なにが違う？",
    body: (
      <><strong>市長</strong>は、市役所のトップとして実際に街を動かす「実行する人」。
      <strong>市議会</strong>は、その市長のやり方やお金の使い方が正しいかを
      <strong>チェックして、決める人たちの集まり</strong>です。市長が１人なのに対し、市議会には大勢の議員がいて、
      いろんな立場から議論します。クルマでいえば、市長がアクセル、市議会がチェック役、というイメージです。</>
    ),
  },
  {
    n: "3", title: "政党と会派、なにが違う？",
    body: (
      <><strong>政党</strong>は、考え方の近い人が集まる全国的なグループ（自民党・立憲民主党・公明党・共産党・維新など）。
      <strong>会派（かいは）</strong>は、<strong>議会の中で一緒に活動するグループ</strong>のことです。
      同じ政党どうしで会派をつくることも多いですが、別の政党や無所属の議員が一緒に会派を組むこともあり、
      <strong>政党と会派は必ずしも同じではありません</strong>。</>
    ),
  },
  {
    n: "4", title: "委員会ってなに？",
    body: (
      <>市の仕事はとても幅広いので、議員全員でまとめて話すのは大変です。そこで、
      <strong>「教育」「福祉」「まちづくり」など分野ごとに分かれて、くわしく話し合う場</strong>をつくります。これが
      <strong>委員会</strong>です。各議員はいくつかの委員会に所属していて、そこでの発言が、その議員が力を入れているテーマのヒントになります。</>
    ),
  },
  {
    n: "5", title: "議会質問ってなに？",
    body: (
      <>議員が、本会議や委員会で<strong>市（市長や担当部署）に向かって質問・要望をすること</strong>です。
      「待機児童を減らしてほしい」「この道路は危ないので直してほしい」など、住民の声を市にぶつける大事な場面です。
      このサイトの各議員ページにある<strong>「この議員が議会で取り上げたこと」</strong>は、市議会の公式な記録（会議録）をもとにしています。</>
    ),
  },
  {
    n: "6", title: "陳情・請願ってなに？",
    body: (
      <><strong>市民の側から</strong>「こうしてほしい」と議会に正式にお願いする仕組みです。
      <strong>請願（せいがん）</strong>は議員の紹介が必要なお願い、<strong>陳情（ちんじょう）</strong>は紹介がなくても出せるお願い、
      というちがいがあります。どちらも、ふつうの市民が政治に声を届けられる入口です。</>
    ),
  },
  {
    n: "7", title: "自分の区の議員に、なにを相談できる？",
    body: (
      <>身近な困りごと——たとえば「公園の遊具が壊れている」「通学路が危ない」「ゴミ出しのルールがわかりにくい」
      といった<strong>暮らしに関わること</strong>は、地元の市議会議員に相談できる場合があります。
      多くの議員が、公式サイトやSNSで問い合わせ先を公開しています。</>
    ),
  },
];

const TERMS: { term: string; desc: string }[] = [
  { term: "会派（かいは）", desc: "議会の中で一緒に活動するグループ。政党と同じとは限りません。" },
  { term: "委員会", desc: "市の仕事を分野ごとに、くわしく話し合う場のこと。" },
  { term: "1期（いっき）", desc: "初当選から今で1期目、という意味。当選した回数を「期」で数えます。" },
  { term: "本会議", desc: "議員全員が集まって、最終的に物事を決める正式な会議。" },
  { term: "会議録", desc: "議会でだれが何を言ったかを記録した公式の議事録。このサイトの出典のもとになっています。" },
  { term: "無所属", desc: "どの政党にも入っていない議員のこと。" },
];

export default function HajimetePage() {
  return (
    <CrayonPage color={COLORS.yellow}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">初</span>
        <h1 className="sp-h1">はじめての地方議会</h1>
        <p className="sp-lead">
          「市議会議員って、結局なにをしている人？」——そんな素朴な疑問に、できるだけやさしい言葉で答えます。
          むずかしい用語は使いません。気になるところだけ読んでも大丈夫です。
        </p>
      </section>

      <main className="sp-main">
        {/* 生活に近い callout */}
        <section className="sp-card" style={{ background: "#E3F0E8", borderColor: "#3E8E5C" }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            地方議員は、あなたの生活に近いことを決めています
          </h2>
          <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 700, color: "#3f5a49", lineHeight: 1.8 }}>
            国会議員が「国全体のこと」を決めるのに対して、市議会議員は<strong>あなたの街の暮らしに近いこと</strong>を話し合って決めています。
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
            {LIFE_ITEMS.map((x) => (
              <span key={x} style={{ display: "inline-flex", alignItems: "center", minHeight: 34, padding: "4px 14px", borderRadius: 999, background: "#FFFDF7", border: "2px solid #CFE3D6", fontSize: 13, fontWeight: 700, color: "#3A342B" }}>
                {x}
              </span>
            ))}
          </div>
        </section>

        {/* 7つの解説ブロック */}
        <section className="sp-items">
          {BLOCKS.map((b) => (
            <div className="sp-item" key={b.n}>
              <span className="sp-item-head">
                <span aria-hidden style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: "50%", background: "#E2A93B", color: "#FFFDF7", fontSize: 13, fontWeight: 900, flex: "none" }}>{b.n}</span>
                <span className="sp-item-title">{b.title}</span>
              </span>
              <span className="sp-item-desc" style={{ fontSize: 14, color: "#6B6050", lineHeight: 1.9 }}>{b.body}</span>
            </div>
          ))}
        </section>

        {/* マナー注意 */}
        <section className="sp-card" style={{ background: "#FBE7E5", borderColor: "#E58A8A" }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#8a3b34" }}>
            大切なお願い：連絡はていねいに
          </h2>
          <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 700, color: "#8a3b34", lineHeight: 1.9 }}>
            議員も一人の人間です。<strong>誹謗中傷（ひぼうちゅうしょう）や、しつこい迷惑な連絡、おどしのような言葉づかいは絶対にやめてください。</strong>
            意見や相談は、ていねいな言葉で伝えましょう。相手を尊重したやりとりが、結果的にあなたの声を一番よく届けます。
          </p>
        </section>

        {/* 用語ミニ辞典 */}
        <section className="sp-card">
          <h2 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 900 }}>ひとことメモ（用語ミニ辞典）</h2>
          <dl style={{ margin: 0, display: "flex", flexDirection: "column" }}>
            {TERMS.map((t, i) => (
              <div key={t.term} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 14px", padding: "12px 0", borderTop: i === 0 ? "none" : "1px solid #EFE3CB" }}>
                <dt style={{ fontWeight: 900, fontSize: 14, whiteSpace: "nowrap" }}>{t.term}</dt>
                <dd style={{ margin: 0, fontSize: 13.5, fontWeight: 500, color: "#8A7E68", lineHeight: 1.8 }}>{t.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* CTA */}
        <section className="sp-cta-band">
          <p className="sp-cta-lead">仕組みがなんとなく分かったら、さっそく見てみましょう。</p>
          <div className="sp-cta-row">
            <Link href="/themes" className="sp-cta sp-cta-primary">生活テーマから探す →</Link>
            <Link href="/preview/machi-home/cities" className="sp-cta sp-cta-secondary">自分の街から探す →</Link>
          </div>
        </section>
      </main>
    </CrayonPage>
  );
}
