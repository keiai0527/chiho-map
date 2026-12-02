import Link from "next/link";
import { getAllMembers } from "@/lib/data";
import { LIFE_THEMES, matchThemesForMember } from "@/lib/themes";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

export const revalidate = false;

export const metadata = {
  title: "生活テーマから探す",
  description:
    "子育て・学校・介護・防災・ゴミ・道路など、暮らしに近いテーマから、議会で取り上げている市議会議員を探せます。",
  alternates: { canonical: "/themes" },
};

export default async function ThemesPage() {
  const all = await getAllMembers();

  // 各テーマごとに「該当する議員数」を数える（入口の目安）
  const countByTheme = new Map<string, number>();
  for (const m of all) {
    for (const id of matchThemesForMember(m)) {
      countByTheme.set(id, (countByTheme.get(id) ?? 0) + 1);
    }
  }

  return (
    <CrayonPage color={COLORS.pink}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">暮</span>
        <h1 className="sp-h1">生活テーマから探す</h1>
        <p className="sp-lead">
          議員の名前や会派がわからなくても大丈夫です。<strong>「子育て」「ゴミ」「防災」</strong> など、
          あなたが気になることから、その話題を議会で取り上げている議員を見つけられます。
        </p>
      </section>

      <main className="sp-main">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 12,
          }}
        >
          {LIFE_THEMES.map((t) => {
            const count = countByTheme.get(t.id) ?? 0;
            return (
              <Link className="sp-item" href={`/themes/${t.id}`} key={t.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <span style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                  <span className="sp-item-head">
                    <span className="sp-item-title">{t.label}</span>
                    {count > 0 && (
                      <span style={{ borderRadius: 999, background: "#E3F0E8", padding: "1px 9px", fontSize: 11, fontWeight: 900, color: "#3E8E5C" }}>{count}名</span>
                    )}
                  </span>
                  <span className="sp-item-desc">{t.blurb}</span>
                </span>
              </Link>
            );
          })}
        </div>

        <p className="sp-note">
          ※ ここでの分類は「この議員が議会でそのテーマに触れたことがある」という<strong>入口の目安</strong>です。
          運営者による評価・実績認定ではありません。判定のもとは各議員ページに載せている公的情報（市議会の会議録など）です。
        </p>

        <section className="sp-cta-band">
          <p className="sp-cta-lead">気になるテーマから、１人だけでも議員を見てみると、街の仕組みが少し見えてきます。</p>
          <div className="sp-cta-row">
            <Link href="/preview/machi-home/cities" className="sp-cta sp-cta-secondary">お住まいの市から探す →</Link>
          </div>
        </section>
      </main>
    </CrayonPage>
  );
}
