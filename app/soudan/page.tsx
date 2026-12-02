import type { Metadata } from "next";
import Link from "next/link";
import { getCities } from "@/lib/data";
import { getCitySoudan } from "@/lib/soudan/cities";
import { NATIONAL_CONTACTS, NATIONAL_SOURCES } from "@/lib/soudan/national";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

export const revalidate = false;

export const metadata: Metadata = {
  title: "くらしの相談ナビ｜お住まいの都市を選んでください",
  description:
    "お金・仕事・住まい・子育て・介護・医療などの困りごとに、お住まいの市の公的な相談窓口と使える可能性がある制度を質問形式でご案内します。",
  alternates: { canonical: "/soudan" },
};

export default async function SoudanEntryPage() {
  const cities = await getCities();
  const supported = cities.filter((c) => getCitySoudan(c.id));

  return (
    <CrayonPage color={COLORS.green} homeHref="/" backHref="/" backLabel="← トップにもどる">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden>
          相
        </span>
        <h1 className="sp-h1">くらしの相談ナビ</h1>
        <p className="sp-lead">
          お金・仕事・住まい・子育て・介護・医療の困りごとに、公的な相談窓口と
          使える可能性がある制度をご案内します。窓口は市によって違うため、
          まずお住まいの市を選んでください。
        </p>
      </section>
      <main className="sp-main">
        <div className="sp-card">
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900, textAlign: "center" }}>
            お住まいの市を選んでください
          </h2>
          <div className="sp-cities" style={{ marginTop: 14 }}>
            {supported.map((c) => (
              <Link key={c.id} href={`/${c.id}/soudan`} className="sp-cityc">
                <span className="sp-cityc-name">{c.name}</span>
                <span className="sp-cityc-count">相談ナビを開く</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="sp-card">
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
            上にない市町村にお住まいの方へ
          </h2>
          <p style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 700, lineHeight: 1.9, color: "#6B6050" }}>
            申し訳ありません。現在の相談ナビは上の11都市に対応しています（順次拡大予定です）。
            お住まいの市区町村でも同じ種類の窓口が用意されていることがほとんどです。
            次の方法で相談先にたどり着けます。
          </p>
          <ol style={{ margin: "10px 0 0", paddingLeft: 22, fontSize: 14, fontWeight: 700, lineHeight: 1.9 }}>
            <li>お住まいの市区町村の役所の代表電話に電話し、困りごとをそのまま伝える（担当窓口を案内してくれます）</li>
            <li>生活費・仕事・住まいの相談は「生活困窮者自立支援の相談窓口」を、役所の窓口で聞く（全国の自治体に設置されています）</li>
          </ol>
          <div style={{ marginTop: 12, borderTop: "1px solid #EFE3CB", paddingTop: 10 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 900 }}>全国どこからでも使える相談先</p>
            <ul style={{ margin: "6px 0 0", paddingLeft: 22, fontSize: 13.5, fontWeight: 700, lineHeight: 2.0 }}>
              <li>
                よりそいホットライン（どんな悩みでも／24時間・無料）：
                <a href="tel:0120279338" style={{ color: "#2B5EA7" }}>
                  0120-279-338
                </a>
              </li>
              <li>
                消費者ホットライン（契約・買い物のトラブル）：
                <a href="tel:188" style={{ color: "#2B5EA7" }}>
                  188
                </a>
              </li>
              <li>
                児童相談所 虐待対応ダイヤル（24時間・無料）：
                <a href="tel:189" style={{ color: "#2B5EA7" }}>
                  189
                </a>
              </li>
              <li>DV相談ナビ：#8008（スマートフォン等からダイヤル）</li>
              <li>{NATIONAL_CONTACTS.keisatsu9110.name}（緊急でない警察相談）：#9110（同上）</li>
            </ul>
            <p style={{ margin: "8px 0 0", fontSize: 12, color: "#A79A82", lineHeight: 1.8 }}>
              命の危険があるときは{" "}
              <a href="tel:110" style={{ color: "#A4322A", fontWeight: 900 }}>
                110（警察）
              </a>
              ・
              <a href="tel:119" style={{ color: "#A4322A", fontWeight: 900 }}>
                119（救急）
              </a>
              へ。
            </p>
          </div>
          <div style={{ marginTop: 12, borderTop: "1px solid #EFE3CB", paddingTop: 10 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 900 }}>制度の公式ページ（全国共通）</p>
            <ul style={{ margin: "6px 0 0", paddingLeft: 22, fontSize: 13, fontWeight: 700, lineHeight: 2.0 }}>
              {[
                NATIONAL_SOURCES.konkyu,
                NATIONAL_SOURCES.hotline188,
                NATIONAL_SOURCES.dvnavi,
                NATIONAL_SOURCES.cfa189,
              ].map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#2B5EA7", textDecoration: "underline" }}
                  >
                    {s.label} ↗
                  </a>
                </li>
              ))}
            </ul>
            <p style={{ margin: "6px 0 0", fontSize: 11.5, color: "#A79A82" }}>
              リンク確認日 {NATIONAL_SOURCES.konkyu.verifiedAt}
            </p>
          </div>
        </div>

        <p className="sp-note">
          このナビは公的な窓口・制度の入口を案内するものです。受けられるかどうかの最終確認は、必ず各窓口で行ってください。
        </p>
      </main>
    </CrayonPage>
  );
}
